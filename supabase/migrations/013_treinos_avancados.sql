-- ETAPA 6: métodos de treino, modelos e versões das fichas. Desfazer: down/013_treinos_avancados_down.sql
alter table training_plans add column is_template boolean not null default false, add column category text not null default '',
  add column version int not null default 1, add column updated_at timestamptz not null default now();
alter table training_plan_items
  add column method text not null default 'tradicional' check (method in ('tradicional','dropset','restpause','piramide_c','piramide_d')),
  add column group_no int,        -- exercícios com o mesmo número formam um bi-set, tri-set ou circuito
  add column set_plan jsonb;      -- série a série: {params, rows:[{reps, load_kg, label}]}
create table training_plan_versions (id uuid primary key default gen_random_uuid(), plan_id uuid not null references training_plans on delete cascade,
  version int not null, snapshot jsonb not null, changed_by uuid not null references profiles, created_at timestamptz not null default now(), unique (plan_id, version));
alter table training_plan_versions enable row level security;
create policy pv_own on training_plan_versions for all
  using (exists (select 1 from training_plans p where p.id = plan_id and p.personal_id = auth.uid()))
  with check (exists (select 1 from training_plans p where p.id = plan_id and p.personal_id = auth.uid()) and is_personal());
-- edita a ficha em uma única transação: guarda a versão anterior, troca os itens e sobe o número da versão
-- (o histórico dos alunos não é afetado: as séries já feitas guardam o nome do exercício)
create function update_plan(p_id uuid, p_name text, p_category text, p_items jsonb) returns void language plpgsql as $$
declare cur training_plans; snap jsonb;
begin
  select * into cur from training_plans where id = p_id;
  if not found then raise exception 'Treino não encontrado'; end if;
  select jsonb_build_object('name', cur.name, 'category', cur.category, 'items', coalesce(jsonb_agg(to_jsonb(i) order by i.position), '[]'::jsonb))
    into snap from training_plan_items i where i.plan_id = p_id;
  insert into training_plan_versions (plan_id, version, snapshot, changed_by) values (p_id, cur.version, snap, auth.uid());
  update training_plans set name = p_name, category = p_category, version = cur.version + 1, updated_at = now() where id = p_id;
  delete from training_plan_items where plan_id = p_id;
  insert into training_plan_items (plan_id, position, name, category, instructions, video_url, sets, reps, load_kg, rest_s, duration_min, notes, method, group_no, set_plan)
  select p_id, (x->>'position')::int, x->>'name', coalesce(x->>'category', ''), coalesce(x->>'instructions', ''), coalesce(x->>'video_url', ''),
    nullif(x->>'sets', '')::int, nullif(x->>'reps', '')::int, nullif(x->>'load_kg', '')::numeric, nullif(x->>'rest_s', '')::int, nullif(x->>'duration_min', '')::int,
    coalesce(x->>'notes', ''), coalesce(x->>'method', 'tradicional'), nullif(x->>'group_no', '')::int, nullif(x->'set_plan', 'null'::jsonb)
  from jsonb_array_elements(p_items) x;
end $$;
