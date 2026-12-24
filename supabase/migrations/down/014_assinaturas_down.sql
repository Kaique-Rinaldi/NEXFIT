drop function admin_resolve_plan_request(uuid, boolean); drop function admin_plan_requests_list(); drop function admin_coupons_list(); drop function admin_create_coupon(text, int, int, date);
drop function admin_upsert_plan(uuid, text, int, int, boolean, text[], int);
create function admin_upsert_plan(p_id uuid, p_name text, p_limit int, p_price int, p_active boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  if p_id is null then insert into saas_plans (name, student_limit, price_cents, active) values (p_name, p_limit, p_price, p_active);
  else update saas_plans set name = p_name, student_limit = p_limit, price_cents = p_price, active = p_active where id = p_id; end if;
  perform admin_log('upsert_plan', p_id, jsonb_build_object('name', p_name, 'limit', p_limit, 'price_cents', p_price, 'active', p_active));
end $$;
revoke all on function admin_upsert_plan(uuid, text, int, int, boolean) from public, anon; grant execute on function admin_upsert_plan(uuid, text, int, int, boolean) to authenticated;
drop function redeem_coupon(text); drop function my_subscription();
drop table coupon_redemptions; drop table coupons; drop table plan_requests;
drop trigger feat_templates on training_plans; drop function enforce_templates(); drop trigger feat_methods on training_plan_items; drop function enforce_methods();
drop policy feat_finance on student_plans; drop policy feat_attendance on attendance; drop policy feat_assessments on assessments;
drop function coach_has_feature(uuid, text);
alter table saas_plans drop column trial_days, drop column features;
