-- ============================================================================
-- ALUMNICONNECT DATABASE v2 — PostgreSQL / Supabase
-- Fresh-project schema. Run 01_schema.sql, then 02_functions_triggers.sql,
-- then 03_rls_policies.sql, then 04_admin_views.sql.
-- This script is designed for a new Supabase project. Back up before adapting
-- it to an existing database; do not drop existing tables to make it fit.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. AUTH / ACCOUNT IDENTITY
-- Supabase Auth owns passwords and sessions in auth.users. This public table
-- stores the app role and account status, using the same UUID as auth.users.
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'alumni' check (role in ('alumni', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. ALUMNI PROFILE (one-to-one with public.users)
create table if not exists public.alumni_profiles (
  id uuid primary key references public.users(id) on delete cascade,
  alumni_number varchar(40) unique,
  first_name varchar(100) not null,
  middle_name varchar(100),
  last_name varchar(100) not null,
  suffix varchar(30),
  contact_number varchar(30),
  batch_year integer not null check (batch_year between 1900 and 2100),
  degree_program varchar(180) not null,
  college_department varchar(180),
  employment_status text check (employment_status in (
    'Employed', 'Self-Employed', 'Unemployed', 'Seeking Opportunities',
    'Further Studies', 'Retired', 'Not Provided'
  )),
  current_company varchar(180),
  job_title varchar(180),
  address text,
  profile_image_url text,
  is_profile_verified boolean not null default false,
  verified_by uuid references public.users(id) on delete set null,
  verified_at timestamptz,
  profile_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. ANNOUNCEMENTS (admin-authored, visible to alumni when published)
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title varchar(255) not null,
  content text not null,
  category varchar(80) not null default 'General',
  cover_image_url text,
  author_id uuid references public.users(id) on delete set null,
  is_published boolean not null default false,
  is_pinned boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. EVENTS
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title varchar(255) not null,
  description text,
  event_type varchar(80) not null default 'Alumni Event',
  event_date timestamptz not null,
  end_date timestamptz,
  venue varchar(255) not null,
  capacity integer check (capacity is null or capacity > 0),
  cover_image_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'cancelled', 'completed')),
  registration_enabled boolean not null default false,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= event_date)
);

-- 5. EVENT REGISTRATIONS (many-to-many bridge: users <-> events)
create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  status text not null default 'registered' check (status in (
    'registered', 'cancelled', 'attended', 'not_attended', 'waitlisted'
  )),
  registered_at timestamptz not null default now(),
  attendance_marked_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (event_id, user_id)
);

-- 6. JOB OPPORTUNITIES (managed by the Alumni Office)
create table if not exists public.job_opportunities (
  id uuid primary key default gen_random_uuid(),
  title varchar(255) not null,
  company_name varchar(180) not null,
  location varchar(180),
  job_type text not null check (job_type in ('Full-time', 'Part-time', 'Contract', 'Internship')),
  description text not null,
  requirements text,
  salary_range varchar(100),
  contact_email varchar(255),
  application_url text,
  posted_by uuid references public.users(id) on delete set null,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. YEARBOOK AVAILABILITY (availability only; no page scans or payments)
create table if not exists public.yearbooks (
  id uuid primary key default gen_random_uuid(),
  batch_year integer not null unique check (batch_year between 1900 and 2100),
  title varchar(255) not null,
  is_available boolean not null default false,
  copies_available integer check (copies_available is null or copies_available >= 0),
  remarks text,
  pickup_instructions text,
  updated_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. ACHIEVEMENT LEVELS (thresholds are configured by the institution)
create table if not exists public.achievement_levels (
  id uuid primary key default gen_random_uuid(),
  level_name varchar(80) not null unique,
  points_required integer not null unique check (points_required >= 0),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. USER POINT BALANCE (one-to-one materialized balance per account)
create table if not exists public.user_points (
  user_id uuid primary key references public.users(id) on delete cascade,
  total_points integer not null default 0 check (total_points >= 0),
  achievement_level_id uuid references public.achievement_levels(id) on delete set null,
  achievement_level varchar(80) not null default 'Unassigned', -- display compatibility for existing API clients
  updated_at timestamptz not null default now()
);

-- 10. POINT TRANSACTIONS (ledger; balance is recalculated from this table)
-- reference_type/reference_id are an optional polymorphic reference pair. They
-- are descriptive pointers, not a relational FK; use the activity columns.
create table if not exists public.point_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  points_delta integer not null check (points_delta <> 0),
  activity_type varchar(100) not null,
  description text,
  reference_type varchar(80),
  reference_id uuid,
  awarded_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 11. BADGE CATALOG
create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  badge_name varchar(100) not null unique,
  description text,
  points_required integer check (points_required is null or points_required >= 0),
  icon_name varchar(60) not null default 'award',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 12. USER BADGES (many-to-many bridge: users <-> badges)
create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  badge_id uuid not null references public.badges(id) on delete cascade,
  date_earned timestamptz not null default now(),
  awarded_by uuid references public.users(id) on delete set null,
  unique (user_id, badge_id)
);

-- 13. REWARDS CATALOG
create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  title varchar(150) not null,
  description text,
  points_cost integer not null check (points_cost > 0),
  is_active boolean not null default true,
  stock_quantity integer check (stock_quantity is null or stock_quantity >= 0),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 14. REWARD REDEMPTIONS (many requests per user/reward)
create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  reward_id uuid not null references public.rewards(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'approved', 'fulfilled', 'rejected', 'cancelled')),
  requested_at timestamptz not null default now(),
  processed_at timestamptz,
  processed_by uuid references public.users(id) on delete set null,
  points_deducted boolean not null default false,
  remarks text
);

-- 15. CONVERSATIONS (one alumni can have multiple support threads)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  alumni_id uuid not null references public.users(id) on delete cascade,
  assigned_admin_id uuid references public.users(id) on delete set null,
  subject varchar(180),
  status text not null default 'open' check (status in ('open', 'pending', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 16. MESSAGES (one conversation has many messages)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.users(id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- 17. DEVICE TOKENS (one user can register multiple mobile devices)
create table if not exists public.device_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  device_token text not null unique,
  platform text not null check (platform in ('android', 'ios', 'web')),
  device_name varchar(120),
  is_active boolean not null default true,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 18. ALUMNI VISIT LOGS (recorded by authorized Alumni Office staff)
create table if not exists public.visit_logs (
  id uuid primary key default gen_random_uuid(),
  visit_code varchar(40) unique,
  user_id uuid references public.users(id) on delete set null,
  visitor_name varchar(180),
  purpose varchar(180) not null,
  office varchar(120),
  visit_time timestamptz not null default now(),
  status text not null default 'completed' check (status in ('pending', 'in_progress', 'completed', 'cancelled')),
  notes text,
  logged_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 19. APP SETTINGS (key/value settings controlled from the admin portal)
create table if not exists public.app_settings (
  setting_key varchar(120) primary key,
  setting_value jsonb not null default '{}'::jsonb,
  description text,
  updated_by uuid references public.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 20. ADMIN AUDIT LOGS (records important administrative changes)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.users(id) on delete set null,
  action varchar(100) not null,
  entity_type varchar(100) not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes used by admin lists, mobile feeds, and relationship joins.
create index if not exists idx_users_role_active on public.users(role, is_active);
create index if not exists idx_profiles_batch on public.alumni_profiles(batch_year);
create index if not exists idx_profiles_department on public.alumni_profiles(college_department);
create index if not exists idx_profiles_employment on public.alumni_profiles(employment_status);
create index if not exists idx_announcements_feed on public.announcements(is_published, is_pinned desc, published_at desc);
create index if not exists idx_events_date_status on public.events(status, event_date);
create index if not exists idx_registrations_event_status on public.event_registrations(event_id, status);
create index if not exists idx_registrations_user on public.event_registrations(user_id, registered_at desc);
create index if not exists idx_jobs_active_created on public.job_opportunities(is_active, created_at desc);
create index if not exists idx_yearbooks_batch on public.yearbooks(batch_year desc);
create index if not exists idx_transactions_user_date on public.point_transactions(user_id, created_at desc);
create index if not exists idx_user_badges_user_date on public.user_badges(user_id, date_earned desc);
create index if not exists idx_redemptions_user_date on public.reward_redemptions(user_id, requested_at desc);
create index if not exists idx_conversations_alumni_updated on public.conversations(alumni_id, updated_at desc);
create index if not exists idx_conversations_admin_updated on public.conversations(assigned_admin_id, updated_at desc);
create index if not exists idx_messages_conversation_date on public.messages(conversation_id, created_at);
create index if not exists idx_device_tokens_user_active on public.device_tokens(user_id, is_active);
create index if not exists idx_visit_logs_time_status on public.visit_logs(visit_time desc, status);
create index if not exists idx_audit_logs_admin_date on public.admin_audit_logs(admin_id, created_at desc);

comment on table public.users is 'Application account role mapped one-to-one to Supabase Auth auth.users.';
comment on table public.alumni_profiles is 'One-to-one alumni details; profile id is also the auth/public user id.';
comment on table public.event_registrations is 'Join table between users and events; unique event/user pair.';
comment on table public.user_badges is 'Join table between users and badges; unique user/badge pair.';
comment on table public.point_transactions is 'Append-only points ledger; user_points.total_points is recalculated from ledger rows.';
comment on table public.yearbooks is 'Tracks physical yearbook availability only; does not store yearbook page scans.';
comment on table public.admin_audit_logs is 'Audit trail for important actions initiated by administrators.';
