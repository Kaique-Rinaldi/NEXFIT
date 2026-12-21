-- ETAPA 3: aceite de termos, pedidos de exclusão (LGPD) e limite de tentativas de login. Desfazer: down/010_privacidade_down.sql
create table consents (user_id uuid not null references profiles on delete cascade, doc text not null check (doc in ('termos','privacidade')),
  version text not null, accepted_at timestamptz not null default now(), primary key (user_id, doc, version));
create table data_requests (id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade,
  kind text not null check (kind = 'delete'), status text not null default 'open' check (status in ('open','done')),
  created_at timestamptz not null default now(), handled_at timestamptz);
create table login_attempts (id bigint generated always as identity primary key, cpf_hash text not null, ip text, at timestamptz not null default now());
create index on login_attempts (cpf_hash, at); create index on login_attempts (ip, at);
alter table consents enable row level security; alter table data_requests enable row level security;
alter table login_attempts enable row level security;  -- sem policies: só a função do servidor acessa
create policy consent_read on consents for select using (user_id = auth.uid());
create policy consent_add on consents for insert with check (user_id = auth.uid());
create policy dr_read on data_requests for select using (user_id = auth.uid());
create policy dr_add on data_requests for insert with check (user_id = auth.uid() and status = 'open');

create function admin_requests_list() returns table (id uuid, email text, created_at timestamptz) language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  return query select r.id, p.email, r.created_at from data_requests r join profiles p on p.id = r.user_id where r.status = 'open' order by r.created_at;
end $$;
-- anonimiza o aluno: some nome, e-mail, telefone, CPF, peso e anotações; contagens de treino ficam sem identificação
create function admin_process_deletion(rid uuid) returns void language plpgsql security definer set search_path = public as $$
declare uid uuid; sids uuid[];
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  select user_id into uid from data_requests where id = rid and status = 'open';
  if uid is null then raise exception 'Pedido não encontrado ou já concluído'; end if;
  select array_agg(id) into sids from students where user_id = uid;
  delete from body_weight_logs where student_id = any(coalesce(sids, '{}'));
  update workout_sessions set notes = '' where student_id = any(coalesce(sids, '{}'));
  update students set name = 'Aluno removido', email = id::text || '@removido.invalid', phone = '',
    cpf = lpad((abs(hashtext(id::text)) % 100000000000)::text, 11, '0'), user_id = null, archived_at = coalesce(archived_at, now()) where id = any(coalesce(sids, '{}'));
  update data_requests set status = 'done', handled_at = now() where id = rid;
  perform admin_log('process_deletion', uid, '{}'::jsonb);
end $$;
do $$ declare f text; begin
  foreach f in array array['admin_requests_list()','admin_process_deletion(uuid)'] loop
    execute format('revoke all on function %s from public, anon', f); execute format('grant execute on function %s to authenticated', f);
  end loop; end $$;
