alter table student_subscriptions drop column plan_id, drop column method;
drop table expenses; drop table student_plans;
delete from saas_plans where name in ('Start','Pro','Business') and not exists (select 1 from coach_subscriptions c where c.plan_id = saas_plans.id);
