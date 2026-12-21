create or replace function student_has_access(sid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from student_subscriptions where student_id = sid
   and starts_on <= (now() at time zone 'America/Sao_Paulo')::date and ends_on >= (now() at time zone 'America/Sao_Paulo')::date) $$;
alter table profiles drop column cpf;
revoke update (archived_at) on students from authenticated;
alter table students drop column archived_at;
