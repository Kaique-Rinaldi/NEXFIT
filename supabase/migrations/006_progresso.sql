create table workout_sessions (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references students,
  plan_id uuid references training_plans on delete set null, plan_name text not null,
  status text not null default 'in_progress' check (status in ('in_progress','completed')),
  started_at timestamptz not null default now(), finished_at timestamptz,
  effort int check (effort between 1 and 10), notes text not null default ''
);
-- o histórico guarda o nome do exercício, então não depende do treino continuar existindo
create table workout_set_logs (
  id uuid primary key default gen_random_uuid(), session_id uuid not null references workout_sessions on delete cascade,
  item_position int not null, item_name text not null, set_number int not null,
  load_kg numeric check (load_kg >= 0), reps int check (reps > 0), minutes int check (minutes > 0),
  unique (session_id, item_position, set_number)
);
create table body_weight_logs (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references students,
  weight_kg numeric(5,1) not null check (weight_kg between 20 and 400),
  logged_on date not null default (now() at time zone 'America/Sao_Paulo')::date, unique (student_id, logged_on)
);
create index on workout_sessions (student_id, started_at); create index on body_weight_logs (student_id, logged_on);

create function is_my_student(sid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from students where id = sid and user_id = auth.uid()) $$;
create function is_my_session(wid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from workout_sessions w join students s on s.id = w.student_id where w.id = wid and s.user_id = auth.uid()) $$;
create function is_my_students_session(wid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from workout_sessions w join students s on s.id = w.student_id where w.id = wid and s.personal_id = auth.uid()) $$;
create function session_student(wid uuid) returns uuid language sql stable security definer set search_path = public as
$$ select student_id from workout_sessions where id = wid $$;

alter table workout_sessions enable row level security;
alter table workout_set_logs enable row level security;
alter table body_weight_logs enable row level security;
create policy ws_student on workout_sessions for all using (is_my_student(student_id)) with check (is_my_student(student_id) and student_has_access(student_id));
create policy ws_personal on workout_sessions for select using (exists (select 1 from students s where s.id = student_id and s.personal_id = auth.uid()));
create policy sl_student on workout_set_logs for all using (is_my_session(session_id))
  with check (is_my_session(session_id) and student_has_access(session_student(session_id)));
create policy sl_personal on workout_set_logs for select using (is_my_students_session(session_id));
create policy bw_student on body_weight_logs for all using (is_my_student(student_id)) with check (is_my_student(student_id) and student_has_access(student_id));
create policy bw_personal on body_weight_logs for select using (exists (select 1 from students s where s.id = student_id and s.personal_id = auth.uid()));

-- um treino não pode ser concluído sem nenhuma série registrada
create function check_complete() returns trigger language plpgsql as $$
begin
  if new.status = 'completed' and not exists (select 1 from workout_set_logs where session_id = new.id) then
    raise exception 'Treino sem séries registradas';
  end if;
  return new;
end $$;
create trigger chk before update on workout_sessions for each row execute function check_complete();
