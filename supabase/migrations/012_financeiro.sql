-- ETAPA 5: financeiro do professor + planos comerciais do NEXFIT. Desfazer: down/012_financeiro_down.sql
create table student_plans (id uuid primary key default gen_random_uuid(), personal_id uuid not null references profiles,
  name text not null, description text not null default '', price numeric(10,2) not null check (price >= 0),
  months int not null default 1 check (months between 1 and 36), active boolean not null default true, created_at timestamptz not null default now());
create table expenses (id uuid primary key default gen_random_uuid(), personal_id uuid not null references profiles,
  description text not null, category text not null default 'Outros', amount numeric(10,2) not null check (amount > 0),
  spent_on date not null default (now() at time zone 'America/Sao_Paulo')::date, notes text not null default '', created_at timestamptz not null default now());
create index on student_plans (personal_id); create index on expenses (personal_id, spent_on);
alter table student_subscriptions add column method text check (method in ('pix','dinheiro','cartao','transferencia','outro')),
  add column plan_id uuid references student_plans;
alter table student_plans enable row level security; alter table expenses enable row level security;
create policy sp_own on student_plans for all using (personal_id = auth.uid()) with check (personal_id = auth.uid() and is_personal());
create policy ex_own on expenses for all using (personal_id = auth.uid()) with check (personal_id = auth.uid() and is_personal());
create policy coach_active on student_plans as restrictive for all to authenticated using (coach_is_active(personal_id));
create policy coach_active on expenses as restrictive for all to authenticated using (coach_is_active(personal_id));
-- planos comerciais propostos (editáveis no painel admin)
insert into saas_plans (name, student_limit, price_cents) values ('Start', 5, 2990), ('Pro', 50, 5990), ('Business', 150, 9990) on conflict (name) do nothing;
