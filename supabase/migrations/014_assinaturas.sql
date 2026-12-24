-- ETAPA 7: recursos por plano, pedidos de mudança de plano e cupons de teste. Desfazer: down/014_assinaturas_down.sql
alter table saas_plans add column features text[] not null default '{}', add column trial_days int not null default 14 check (trial_days between 0 and 365);
update saas_plans set features = array['financeiro','avaliacoes','presenca','alertas','metodos'] where name in ('Piloto','Pro','Business');

create function coach_has_feature(pid uuid, feat text) returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select feat = any(p.features) from coach_subscriptions s join saas_plans p on p.id = s.plan_id where s.profile_id = pid), false) $$;
-- a trava vale no banco, não só na tela
create policy feat_assessments on assessments as restrictive for all to authenticated using (coach_has_feature((select s.personal_id from students s where s.id = student_id), 'avaliacoes'));
create policy feat_attendance on attendance as restrictive for all to authenticated using (coach_has_feature((select s.personal_id from students s where s.id = student_id), 'presenca'));
create policy feat_finance on student_plans as restrictive for all to authenticated using (coach_has_feature(personal_id, 'financeiro'));
create function enforce_methods() returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid;
begin
  select personal_id into owner from training_plans where id = new.plan_id;
  if (new.method <> 'tradicional' or new.group_no is not null) and not coach_has_feature(owner, 'metodos') then
    raise exception 'Métodos avançados não estão disponíveis no seu plano.'; end if;
  return new;
end $$;
create trigger feat_methods before insert or update on training_plan_items for each row execute function enforce_methods();
create function enforce_templates() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_template and not coach_has_feature(new.personal_id, 'metodos') then raise exception 'Modelos de treino não estão disponíveis no seu plano.'; end if;
  return new;
end $$;
create trigger feat_templates before insert on training_plans for each row execute function enforce_templates();

create table plan_requests (id uuid primary key default gen_random_uuid(), profile_id uuid not null references profiles on delete cascade, plan_id uuid not null references saas_plans,
  status text not null default 'open' check (status in ('open','approved','rejected')), created_at timestamptz not null default now(), handled_at timestamptz);
create table coupons (code text primary key check (code = upper(code)), extra_days int not null check (extra_days between 1 and 365), max_uses int not null default 1 check (max_uses > 0),
  uses int not null default 0, expires_on date, active boolean not null default true, created_at timestamptz not null default now());
create table coupon_redemptions (profile_id uuid not null references profiles on delete cascade, code text not null references coupons, redeemed_at timestamptz not null default now(), primary key (profile_id, code));
alter table plan_requests enable row level security; alter table coupons enable row level security; alter table coupon_redemptions enable row level security;
create policy pr_read on plan_requests for select using (profile_id = auth.uid());
create policy pr_add on plan_requests for insert with check (profile_id = auth.uid() and status = 'open');

create function my_subscription() returns json language sql stable security definer set search_path = public as $$
  select json_build_object('plan', p.name, 'features', coalesce(p.features, '{}'), 'student_limit', p.student_limit, 'status', s.status, 'trial_ends_on', s.trial_ends_on, 'period_end', s.current_period_end,
    'students', (select count(*) from students st where st.personal_id = auth.uid() and st.archived_at is null))
  from coach_subscriptions s left join saas_plans p on p.id = s.plan_id where s.profile_id = auth.uid() $$;
create function redeem_coupon(p_code text) returns text language plpgsql security definer set search_path = public as $$
declare c coupons; sub coach_subscriptions; d date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'personal') then raise exception 'Acesso negado'; end if;
  select * into c from coupons where code = upper(trim(p_code)) and active for update;
  if not found or (c.expires_on is not null and c.expires_on < d) or c.uses >= c.max_uses then raise exception 'Cupom inválido ou esgotado.'; end if;
  if exists (select 1 from coupon_redemptions where profile_id = auth.uid() and code = c.code) then raise exception 'Você já usou este cupom.'; end if;
  select * into sub from coach_subscriptions where profile_id = auth.uid();
  if not found or sub.status <> 'trial' then raise exception 'Este cupom vale apenas para contas em período de teste.'; end if;
  update coach_subscriptions set trial_ends_on = greatest(coalesce(trial_ends_on, d), d) + c.extra_days, updated_at = now() where profile_id = auth.uid();
  update coupons set uses = uses + 1 where code = c.code;
  insert into coupon_redemptions (profile_id, code) values (auth.uid(), c.code);
  return 'Cupom aplicado: mais ' || c.extra_days || ' dias de teste.';
end $$;

drop function admin_upsert_plan(uuid, text, int, int, boolean);
create function admin_upsert_plan(p_id uuid, p_name text, p_limit int, p_price int, p_active boolean, p_features text[], p_trial int) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  if exists (select 1 from unnest(p_features) f where f not in ('financeiro','avaliacoes','presenca','alertas','metodos')) then raise exception 'Recurso desconhecido'; end if;
  if p_id is null then insert into saas_plans (name, student_limit, price_cents, active, features, trial_days) values (p_name, p_limit, p_price, p_active, p_features, p_trial);
  else update saas_plans set name = p_name, student_limit = p_limit, price_cents = p_price, active = p_active, features = p_features, trial_days = p_trial where id = p_id; end if;
  perform admin_log('upsert_plan', p_id, jsonb_build_object('name', p_name, 'limit', p_limit, 'price_cents', p_price, 'features', p_features, 'trial_days', p_trial));
end $$;
create function admin_create_coupon(p_code text, p_days int, p_max int, p_exp date) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  insert into coupons (code, extra_days, max_uses, expires_on) values (upper(trim(p_code)), p_days, p_max, p_exp);
  perform admin_log('create_coupon', null, jsonb_build_object('code', upper(trim(p_code)), 'days', p_days, 'max', p_max));
end $$;
create function admin_coupons_list() returns table (code text, extra_days int, max_uses int, uses int, expires_on date) language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  return query select c.code, c.extra_days, c.max_uses, c.uses, c.expires_on from coupons c order by c.created_at desc;
end $$;
create function admin_plan_requests_list() returns table (id uuid, email text, plan_name text, created_at timestamptz) language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  return query select r.id, p.email, pl.name, r.created_at from plan_requests r join profiles p on p.id = r.profile_id join saas_plans pl on pl.id = r.plan_id where r.status = 'open' order by r.created_at;
end $$;
-- aprovar muda só o plano; o status e o vencimento da cobrança continuam sob seu controle (cobrança manual)
create function admin_resolve_plan_request(rid uuid, approve boolean) returns void language plpgsql security definer set search_path = public as $$
declare r plan_requests;
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  select * into r from plan_requests where id = rid and status = 'open';
  if not found then raise exception 'Pedido não encontrado'; end if;
  if approve then
    insert into coach_subscriptions (profile_id, plan_id, status) values (r.profile_id, r.plan_id, 'trial')
    on conflict (profile_id) do update set plan_id = excluded.plan_id, updated_at = now();
  end if;
  update plan_requests set status = case when approve then 'approved' else 'rejected' end, handled_at = now() where id = rid;
  perform admin_log(case when approve then 'approve_plan' else 'reject_plan' end, r.profile_id, jsonb_build_object('plan', r.plan_id));
end $$;
do $$ declare f text; begin
  foreach f in array array['admin_upsert_plan(uuid,text,int,int,boolean,text[],int)','admin_create_coupon(text,int,int,date)','admin_coupons_list()','admin_plan_requests_list()','admin_resolve_plan_request(uuid,boolean)','my_subscription()','redeem_coupon(text)'] loop
    execute format('revoke all on function %s from public, anon', f); execute format('grant execute on function %s to authenticated', f);
  end loop; end $$;
