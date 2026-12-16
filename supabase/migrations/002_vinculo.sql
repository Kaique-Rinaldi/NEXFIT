-- liga o aluno a uma conta que já existia antes do cadastro
create function link_student() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.user_id := (select id from profiles where lower(email) = lower(new.email) and role = 'student' limit 1);
  return new;
end $$;
create trigger link before insert on students for each row execute function link_student();
update students s set user_id = p.id from profiles p
where s.user_id is null and lower(p.email) = lower(s.email) and p.role = 'student';
