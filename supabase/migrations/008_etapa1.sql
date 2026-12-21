-- ETAPA 1: arquivar alunos e login por CPF. Para desfazer: down/008_etapa1_down.sql
alter table students add column archived_at timestamptz;
grant update (archived_at) on students to authenticated;
alter table profiles add column cpf text unique check (cpf ~ '^\d{11}$');
-- aluno arquivado perde o acesso, mas todo o histórico continua guardado
create or replace function student_has_access(sid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from student_subscriptions ss join students s on s.id = ss.student_id
   where ss.student_id = sid and s.archived_at is null
   and ss.starts_on <= (now() at time zone 'America/Sao_Paulo')::date and ss.ends_on >= (now() at time zone 'America/Sao_Paulo')::date) $$;
