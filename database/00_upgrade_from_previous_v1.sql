-- ============================================================================
-- OPTIONAL UPGRADE PATCH — only for the earlier AlumniConnect v1 schema.
-- Run this BEFORE 01_schema.sql, then run 01–04 in order.
-- Do NOT run on a brand-new Supabase project.
-- Back up your database first.
-- ============================================================================

alter table if exists public.users
  add column if not exists is_active boolean not null default true;

alter table if exists public.alumni_profiles
  add column if not exists alumni_number varchar(40),
  add column if not exists suffix varchar(30),
  add column if not exists college_department varchar(180),
  add column if not exists verified_by uuid references public.users(id) on delete set null,
  add column if not exists verified_at timestamptz,
  add column if not exists profile_completed_at timestamptz,
  add column if not exists created_at timestamptz not null default now();

alter table if exists public.announcements
  add column if not exists category varchar(80) not null default 'General',
  add column if not exists cover_image_url text;

alter table if exists public.events
  add column if not exists event_type varchar(80) not null default 'Alumni Event',
  add column if not exists cover_image_url text;

alter table if exists public.event_registrations
  add column if not exists attendance_marked_at timestamptz;

alter table if exists public.job_opportunities
  add column if not exists requirements text,
  add column if not exists salary_range varchar(100);

alter table if exists public.yearbooks
  add column if not exists copies_available integer,
  add column if not exists pickup_instructions text;

alter table if exists public.achievement_levels
  add column if not exists sort_order integer not null default 0,
  add column if not exists updated_at timestamptz not null default now();

alter table if exists public.user_points
  add column if not exists achievement_level_id uuid references public.achievement_levels(id) on delete set null,
  add column if not exists achievement_level varchar(80) not null default 'Unassigned';

alter table if exists public.rewards
  add column if not exists stock_quantity integer,
  add column if not exists image_url text;

alter table if exists public.visit_logs
  add column if not exists visit_code varchar(40),
  add column if not exists visitor_name varchar(180),
  add column if not exists office varchar(120),
  add column if not exists status text not null default 'completed';

alter table if exists public.device_tokens
  add column if not exists updated_at timestamptz not null default now();

-- Replace older status checks with the v2 accepted values.
DO $$
BEGIN
  IF to_regclass('public.alumni_profiles') IS NOT NULL THEN
    ALTER TABLE public.alumni_profiles DROP CONSTRAINT IF EXISTS alumni_profiles_employment_status_check;
    ALTER TABLE public.alumni_profiles ADD CONSTRAINT alumni_profiles_employment_status_check
      CHECK (employment_status IS NULL OR employment_status IN (
        'Employed', 'Self-Employed', 'Unemployed', 'Seeking Opportunities',
        'Further Studies', 'Retired', 'Not Provided'
      ));
  END IF;
  IF to_regclass('public.events') IS NOT NULL THEN
    ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_status_check;
    ALTER TABLE public.events ADD CONSTRAINT events_status_check
      CHECK (status IN ('draft', 'published', 'cancelled', 'completed'));
  END IF;
  IF to_regclass('public.event_registrations') IS NOT NULL THEN
    ALTER TABLE public.event_registrations DROP CONSTRAINT IF EXISTS event_registrations_status_check;
    ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_status_check
      CHECK (status IN ('registered', 'cancelled', 'attended', 'not_attended', 'waitlisted'));
  END IF;
  IF to_regclass('public.visit_logs') IS NOT NULL THEN
    ALTER TABLE public.visit_logs DROP CONSTRAINT IF EXISTS visit_logs_status_check;
    ALTER TABLE public.visit_logs ADD CONSTRAINT visit_logs_status_check
      CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled'));
  END IF;
END;
$$;

-- Fill the new visit status and department values as unspecified rather than
-- inventing details about existing alumni or visitor records.
update public.visit_logs set status = 'completed' where status is null;
