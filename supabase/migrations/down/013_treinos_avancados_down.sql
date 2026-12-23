drop function update_plan(uuid, text, text, jsonb); drop table training_plan_versions;
alter table training_plan_items drop column set_plan, drop column group_no, drop column method;
alter table training_plans drop column updated_at, drop column version, drop column category, drop column is_template;
-- se você chegou a rodar a antiga migration da agenda: drop table appointments;
