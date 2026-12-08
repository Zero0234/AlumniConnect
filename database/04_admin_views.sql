-- ============================================================================
-- ALUMNICONNECT DATABASE v2 — ADMIN READ VIEWS
-- Run after RLS policies. These views use the caller's privileges/RLS.
-- ============================================================================

create or replace view public.admin_dashboard_summary
with (security_invoker = true)
as
select
  (select count(*) from public.alumni_profiles) as total_alumni,
  (select count(*) from public.users where role = 'alumni' and is_active = true) as active_alumni_accounts,
  (select count(*) from public.events where status = 'published') as published_events,
  (select count(*) from public.event_registrations where status in ('registered', 'attended')) as total_event_registrations,
  (select count(*) from public.event_registrations where status = 'attended') as event_attendance,
  (select count(*) from public.job_opportunities where is_active = true and (expires_at is null or expires_at >= now())) as active_jobs,
  (select count(*) from public.yearbooks where is_available = true) as available_yearbooks,
  (select count(*) from public.visit_logs where status in ('pending', 'in_progress')) as pending_visits,
  (select coalesce(sum(total_points), 0) from public.user_points) as total_engagement_points
where public.is_admin();

create or replace view public.admin_alumni_directory
with (security_invoker = true)
as
select
  p.id,
  p.alumni_number,
  u.email,
  u.role,
  u.is_active,
  p.first_name,
  p.middle_name,
  p.last_name,
  p.suffix,
  p.contact_number,
  p.batch_year,
  p.degree_program,
  p.college_department,
  p.employment_status,
  p.current_company,
  p.job_title,
  p.address,
  p.profile_image_url,
  p.is_profile_verified,
  p.verified_at,
  p.created_at,
  p.updated_at,
  coalesce(up.total_points, 0) as total_points,
  al.level_name as achievement_level
from public.alumni_profiles p
join public.users u on u.id = p.id
left join public.user_points up on up.user_id = p.id
left join public.achievement_levels al on al.id = up.achievement_level_id
where public.is_admin();

create or replace view public.admin_event_summary
with (security_invoker = true)
as
select
  e.*,
  count(er.id) filter (where er.status in ('registered', 'attended')) as registration_count,
  count(er.id) filter (where er.status = 'attended') as attendance_count
from public.events e
left join public.event_registrations er on er.event_id = e.id
where public.is_admin()
group by e.id;

create or replace view public.admin_department_summary
with (security_invoker = true)
as
select
  coalesce(nullif(p.college_department, ''), 'Unspecified') as college_department,
  count(*) as total_alumni,
  count(*) filter (where p.employment_status = 'Employed') as employed,
  count(*) filter (where p.employment_status = 'Self-Employed') as self_employed,
  count(*) filter (where p.employment_status = 'Seeking Opportunities') as seeking_opportunities,
  count(*) filter (where p.employment_status = 'Further Studies') as further_studies,
  count(*) filter (where p.is_profile_verified = true) as verified_profiles
from public.alumni_profiles p
where public.is_admin()
group by coalesce(nullif(p.college_department, ''), 'Unspecified');

grant select on public.admin_dashboard_summary to authenticated;
grant select on public.admin_alumni_directory to authenticated;
grant select on public.admin_event_summary to authenticated;
grant select on public.admin_department_summary to authenticated;
