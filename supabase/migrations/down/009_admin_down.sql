drop trigger student_limit on students; drop function enforce_student_limit();
drop policy coach_active on students; drop policy coach_active on exercises; drop policy coach_active on training_plans;
create or replace function is_personal() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'personal') $$;
create or replace function student_has_access(sid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from student_subscriptions ss join students s on s.id = ss.student_id
   where ss.student_id = sid and s.archived_at is null
   and ss.starts_on <= (now() at time zone 'America/Sao_Paulo')::date and ss.ends_on >= (now() at time zone 'America/Sao_Paulo')::date) $$;
drop function admin_logs_list(); drop function admin_upsert_plan(uuid,text,int,int,boolean); drop function admin_set_subscription(uuid,uuid,text,date,date);
drop function admin_set_status(uuid,text); drop function admin_metrics(); drop function admin_coaches(); drop function admin_log(text,uuid,jsonb);
drop function coach_is_active(uuid); drop function is_admin();
drop table admin_logs; drop table coach_subscriptions; drop table saas_plans; drop table platform_admins;
alter table profiles drop column account_status;
