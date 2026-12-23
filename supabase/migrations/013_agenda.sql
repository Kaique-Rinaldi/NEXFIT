-- ETAPA 6: agenda. Desfazer: down/013_agenda_down.sql
create extension if not exists btree_gist;
create table appointments (
  id uuid primary key default gen_random_uuid(), personal_id uuid not null references profiles, student_id uuid not null references students,
  starts_at timestamptz not null, ends_at timestamptz not null check (ends_at > starts_at),
  status text not null default 'scheduled' check (status in ('scheduled','done','missed','cancelled')),
  series_id uuid, notes text not null default '', created_at timestamptz not null default now(),
  -- o próprio banco impede dois atendimentos agendados no mesmo horário do mesmo professor
  constraint no_overlap exclude using gist (personal_id with =, tstzrange(starts_at, ends_at) with &&) where (status = 'scheduled'));
create index on appointments (personal_id, starts_at); create index on appointments (student_id, starts_at);
alter table appointments enable row level security;
create policy ap_personal on appointments for all
  using (personal_id = auth.uid())
  with check (personal_id = auth.uid() and is_personal() and exists (select 1 from students s where s.id = student_id and s.personal_id = auth.uid()));
create policy ap_student on appointments for select using (is_my_student(student_id));
create policy coach_active on appointments as restrictive for all to authenticated using (coach_is_active(personal_id));
