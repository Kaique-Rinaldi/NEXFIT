create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'student' check (role in ('personal','student')),
  email text not null, created_at timestamptz not null default now()
);
create table students (
  id uuid primary key default gen_random_uuid(),
  personal_id uuid not null references profiles,
  user_id uuid unique references profiles,
  name text not null, email text not null, phone text not null,
  cpf text not null unique check (cpf ~ '^\d{11}$'),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index students_email on students (lower(email));
create index on students (personal_id);
create table exercises (
  id uuid primary key default gen_random_uuid(),
  personal_id uuid not null references profiles,
  name text not null, modality text not null check (modality in ('Musculação','Futebol')),
  category text not null default '', equipment text not null default '', instructions text not null default '',
  video_url text not null default '' check (video_url = '' or video_url like 'https://%'),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on exercises (personal_id);
-- cada linha é um pagamento confirmado: serve de histórico de renovações
create table student_subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students,
  plan_name text not null, amount numeric(10,2) not null check (amount >= 0),
  paid_at date not null, starts_on date not null, ends_on date not null check (ends_on >= starts_on),
  created_at timestamptz not null default now()
);
create index on student_subscriptions (student_id);

create function touch() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger t before update on students for each row execute function touch();
create trigger t before update on exercises for each row execute function touch();

-- cria o perfil e liga a conta ao aluno já cadastrado com o mesmo e-mail
create function on_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email) values (new.id, new.email);
  update students set user_id = new.id where lower(email) = lower(new.email) and user_id is null;
  return new;
end $$;
create trigger new_user after insert on auth.users for each row execute function on_new_user();

create function is_personal() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'personal') $$;

alter table profiles enable row level security;
alter table students enable row level security;
alter table exercises enable row level security;
alter table student_subscriptions enable row level security;

create policy own_profile on profiles for select using (id = auth.uid());
create policy personal_students on students for all
  using (personal_id = auth.uid()) with check (personal_id = auth.uid() and is_personal());
create policy own_student on students for select using (user_id = auth.uid());
create policy personal_exercises on exercises for all
  using (personal_id = auth.uid()) with check (personal_id = auth.uid() and is_personal());
create policy personal_subs on student_subscriptions for all
  using (exists (select 1 from students s where s.id = student_id and s.personal_id = auth.uid()))
  with check (exists (select 1 from students s where s.id = student_id and s.personal_id = auth.uid()));
create policy own_subs on student_subscriptions for select
  using (exists (select 1 from students s where s.id = student_id and s.user_id = auth.uid()));

-- o professor não pode escolher nem trocar a conta ligada ao aluno
revoke insert, update on students from anon, authenticated;
grant insert (personal_id, name, email, phone, cpf), update (name, phone, cpf) on students to authenticated;
