-- ETAPA 2: painel administrativo da Decillion. Para desfazer: down/009_admin_down.sql
alter table profiles add column account_status text not null default 'active' check (account_status in ('active','suspended'));
create table platform_admins (user_id uuid primary key references profiles on delete cascade);
create table saas_plans (id uuid primary key default gen_random_uuid(), name text not null unique,
  student_limit int not null check (student_limit > 0), price_cents int not null default 0 check (price_cents >= 0),
  active boolean not null default true, created_at timestamptz not null default now());
create table coach_subscriptions (profile_id uuid primary key references profiles on delete cascade, plan_id uuid references saas_plans,
  status text not null default 'trial' check (status in ('trial','active','past_due','canceled')),
  trial_ends_on date, current_period_end date, updated_at timestamptz not null default now());
create table admin_logs (id uuid primary key default gen_random_uuid(), admin_id uuid not null, action text not null, target uuid,
  details jsonb not null default '{}', created_at timestamptz not null default now());
alter table platform_admins enable row level security;  -- sem policies: ninguém lê pela API
alter table admin_logs enable row level security;       -- sem policies: só as funções do admin
alter table saas_plans enable row level security;
alter table coach_subscriptions enable row level security;
create policy plans_read on saas_plans for select to authenticated using (true);
create policy sub_own on coach_subscriptions for select using (profile_id = auth.uid());

create function is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from platform_admins where user_id = auth.uid()) $$;
-- conta ativa = não suspensa e sem assinatura vencida/cancelada
create function coach_is_active(pid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles p where p.id = pid and p.account_status = 'active')
   and not exists (select 1 from coach_subscriptions s where s.profile_id = pid and (s.status in ('past_due','canceled')
     or (s.status = 'trial' and s.trial_ends_on < (now() at time zone 'America/Sao_Paulo')::date)
     or (s.status = 'active' and s.current_period_end < (now() at time zone 'America/Sao_Paulo')::date))) $$;
create or replace function is_personal() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'personal') and coach_is_active(auth.uid()) $$;
create or replace function student_has_access(sid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from student_subscriptions ss join students s on s.id = ss.student_id
   where ss.student_id = sid and s.archived_at is null and coach_is_active(s.personal_id)
   and ss.starts_on <= (now() at time zone 'America/Sao_Paulo')::date and ss.ends_on >= (now() at time zone 'America/Sao_Paulo')::date) $$;
-- conta suspensa perde o acesso aos próprios dados (políticas restritivas somam-se às existentes)
create policy coach_active on students as restrictive for all to authenticated using (coach_is_active(personal_id));
create policy coach_active on exercises as restrictive for all to authenticated using (coach_is_active(personal_id));
create policy coach_active on training_plans as restrictive for all to authenticated using (coach_is_active(personal_id));

-- profissionais já existentes continuam funcionando: ficam no plano "Piloto"
insert into saas_plans (name, student_limit, price_cents) values ('Piloto', 1000, 0);
insert into coach_subscriptions (profile_id, plan_id, status) select p.id, (select id from saas_plans where name = 'Piloto'), 'active' from profiles p where p.role = 'personal';

create function enforce_student_limit() returns trigger language plpgsql security definer set search_path = public as $$
declare lim int; cnt int;
begin
  select coalesce(pl.student_limit, 10) into lim from (select 1) x left join coach_subscriptions cs on cs.profile_id = new.personal_id left join saas_plans pl on pl.id = cs.plan_id;
  select count(*) into cnt from students where personal_id = new.personal_id and archived_at is null;
  if cnt >= lim then raise exception 'Limite de alunos do plano atingido (%). Arquive alunos ou fale com a Decillion.', lim; end if;
  return new;
end $$;
create trigger student_limit before insert on students for each row execute function enforce_student_limit();

create function admin_log(a text, t uuid, d jsonb) returns void language sql security definer set search_path = public as
$$ insert into admin_logs (admin_id, action, target, details) values (auth.uid(), a, t, d) $$;
create function admin_coaches() returns table (id uuid, email text, created_at timestamptz, account_status text, plan_name text, sub_status text, trial_ends_on date, current_period_end date, students bigint, blocked boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  return query select p.id, p.email, p.created_at, p.account_status, pl.name, s.status, s.trial_ends_on, s.current_period_end,
    (select count(*) from students st where st.personal_id = p.id and st.archived_at is null), not coach_is_active(p.id)
  from profiles p left join coach_subscriptions s on s.profile_id = p.id left join saas_plans pl on pl.id = s.plan_id
  where p.role = 'personal' order by p.created_at desc;
end $$;
create function admin_metrics() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  return json_build_object(
    'coaches', (select count(*) from profiles where role = 'personal'),
    'students', (select count(*) from students where archived_at is null),
    'active_accounts', (select count(*) from profiles where role = 'personal' and account_status = 'active'),
    'suspended', (select count(*) from profiles where role = 'personal' and account_status = 'suspended'),
    'trials', (select count(*) from coach_subscriptions where status = 'trial'),
    'active_subs', (select count(*) from coach_subscriptions where status = 'active'),
    'mrr_cents', (select coalesce(sum(pl.price_cents), 0) from coach_subscriptions s join saas_plans pl on pl.id = s.plan_id where s.status = 'active'),
    'signups_30d', (select count(*) from profiles where role = 'personal' and created_at > now() - interval '30 days'));
end $$;
create function admin_set_status(pid uuid, new_status text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  if new_status not in ('active','suspended') then raise exception 'Status inválido'; end if;
  update profiles set account_status = new_status where id = pid and role = 'personal';
  perform admin_log('set_status', pid, jsonb_build_object('status', new_status));
end $$;
create function admin_set_subscription(pid uuid, p_plan uuid, p_status text, p_trial date, p_period date) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  insert into coach_subscriptions (profile_id, plan_id, status, trial_ends_on, current_period_end) values (pid, p_plan, p_status, p_trial, p_period)
  on conflict (profile_id) do update set plan_id = excluded.plan_id, status = excluded.status, trial_ends_on = excluded.trial_ends_on, current_period_end = excluded.current_period_end, updated_at = now();
  perform admin_log('set_subscription', pid, jsonb_build_object('plan', p_plan, 'status', p_status, 'trial_ends_on', p_trial, 'period_end', p_period));
end $$;
create function admin_upsert_plan(p_id uuid, p_name text, p_limit int, p_price int, p_active boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  if p_id is null then insert into saas_plans (name, student_limit, price_cents, active) values (p_name, p_limit, p_price, p_active);
  else update saas_plans set name = p_name, student_limit = p_limit, price_cents = p_price, active = p_active where id = p_id; end if;
  perform admin_log('upsert_plan', p_id, jsonb_build_object('name', p_name, 'limit', p_limit, 'price_cents', p_price, 'active', p_active));
end $$;
create function admin_logs_list() returns table (action text, target_email text, details jsonb, created_at timestamptz) language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  return query select l.action, p.email, l.details, l.created_at from admin_logs l left join profiles p on p.id = l.target order by l.created_at desc limit 50;
end $$;
revoke all on function admin_log(text, uuid, jsonb) from public, anon, authenticated;
do $$ declare f text; begin
  foreach f in array array['admin_coaches()','admin_metrics()','admin_set_status(uuid,text)','admin_set_subscription(uuid,uuid,text,date,date)','admin_upsert_plan(uuid,text,int,int,boolean)','admin_logs_list()'] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
