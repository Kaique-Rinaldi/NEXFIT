-- ETAPA 4: avaliação física e presença. Desfazer: down/011_gestao_down.sql
create table assessments (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references students,
  assessed_on date not null default (now() at time zone 'America/Sao_Paulo')::date,
  weight_kg numeric(5,1) not null check (weight_kg between 20 and 400),
  height_cm numeric(4,1) not null check (height_cm between 80 and 250),
  bmi numeric(4,1) generated always as (round(weight_kg / ((height_cm / 100) * (height_cm / 100)), 1)) stored,
  notes text not null default '', created_at timestamptz not null default now());
create table attendance (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references students, day date not null,
  status text not null check (status in ('present','absent','excused')), created_at timestamptz not null default now(),
  unique (student_id, day));
create index on assessments (student_id, assessed_on); create index on attendance (student_id, day);
alter table assessments enable row level security; alter table attendance enable row level security;
create policy as_personal on assessments for all
  using (exists (select 1 from students s where s.id = student_id and s.personal_id = auth.uid()))
  with check (exists (select 1 from students s where s.id = student_id and s.personal_id = auth.uid()) and is_personal());
create policy at_personal on attendance for all
  using (exists (select 1 from students s where s.id = student_id and s.personal_id = auth.uid()))
  with check (exists (select 1 from students s where s.id = student_id and s.personal_id = auth.uid()) and is_personal());
create policy as_student on assessments for select using (is_my_student(student_id));
create policy at_student on attendance for select using (is_my_student(student_id));
