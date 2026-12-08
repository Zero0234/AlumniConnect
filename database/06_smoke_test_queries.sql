-- Run in Supabase SQL Editor after the database scripts.
-- These queries inspect the schema; they do not modify application records.

-- 1. Confirm that all 20 expected application tables exist.
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'users','alumni_profiles','announcements','events','event_registrations',
    'job_opportunities','yearbooks','achievement_levels','user_points',
    'point_transactions','badges','user_badges','rewards','reward_redemptions',
    'conversations','messages','device_tokens','visit_logs','app_settings',
    'admin_audit_logs'
  )
order by table_name;

-- 2. Confirm RLS is enabled on the application tables.
select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'users','alumni_profiles','announcements','events','event_registrations',
    'job_opportunities','yearbooks','achievement_levels','user_points',
    'point_transactions','badges','user_badges','rewards','reward_redemptions',
    'conversations','messages','device_tokens','visit_logs','app_settings',
    'admin_audit_logs'
  )
order by c.relname;

-- 3. Confirm the Auth trigger is present.
select trigger_name, event_object_schema, event_object_table
from information_schema.triggers
where trigger_schema = 'auth'
  and event_object_table = 'users'
order by trigger_name;

-- 4. Confirm the admin views exist.
select table_name
from information_schema.views
where table_schema = 'public'
  and table_name like 'admin_%'
order by table_name;

-- 5. Inspect counts after sample/authorized records have been added.
select * from public.admin_dashboard_summary;
