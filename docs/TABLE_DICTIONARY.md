# AlumniConnect v2 — Table Dictionary

The schema contains 20 tables. IDs are UUIDs. Unless noted otherwise, timestamps use `timestamptz` and are assigned by PostgreSQL.

| # | Table | Purpose | Primary relationships | Admin dashboard use |
|---:|---|---|---|---|
| 1 | `users` | Application account and role linked to Supabase Auth | `id → auth.users.id` | Admin identity, roles, account active state |
| 2 | `alumni_profiles` | Personal, academic, and employment profile | `id → users.id`; `verified_by → users.id` | Alumni Records, reports |
| 3 | `announcements` | News and notices published by staff | `author_id → users.id` | Announcements |
| 4 | `events` | Alumni activities and institutional events | `created_by → users.id` | Event Management, dashboard |
| 5 | `event_registrations` | Per-user event registration/attendance | `event_id → events.id`; `user_id → users.id` | Event registrations and attendance |
| 6 | `job_opportunities` | Career listings | `posted_by → users.id` | Job Opportunities |
| 7 | `yearbooks` | Yearbook availability per batch year | `updated_by → users.id` | Yearbook Availability |
| 8 | `achievement_levels` | Configured level names and point thresholds | Referenced by `user_points.achievement_level_id` | Engagement Points |
| 9 | `user_points` | Current points balance and active level | `user_id → users.id`; `achievement_level_id → achievement_levels.id` | Engagement Points, dashboard |
| 10 | `point_transactions` | Append-only point award/deduction ledger | `user_id → users.id`; `awarded_by → users.id` | Engagement Points, audit/history |
| 11 | `badges` | Available badge catalog | Referenced by `user_badges.badge_id` | Engagement Points |
| 12 | `user_badges` | Badge awards to alumni | `user_id → users.id`; `badge_id → badges.id` | Engagement Points |
| 13 | `rewards` | Redeemable rewards catalog | Referenced by `reward_redemptions.reward_id` | Engagement Points |
| 14 | `reward_redemptions` | Alumni reward requests and processing | `user_id → users.id`; `reward_id → rewards.id`; `processed_by → users.id` | Engagement Points |
| 15 | `conversations` | Alumni support threads | `alumni_id`, `assigned_admin_id → users.id` | Messages |
| 16 | `messages` | Individual conversation messages | `conversation_id → conversations.id`; `sender_id → users.id` | Messages |
| 17 | `device_tokens` | Active FCM tokens for user devices | `user_id → users.id` | Notification delivery support |
| 18 | `visit_logs` | Alumni office visit history | optional `user_id`, `logged_by → users.id` | Visit Log, reports |
| 19 | `app_settings` | JSON settings values keyed by setting name | `updated_by → users.id` | Settings |
| 20 | `admin_audit_logs` | History of important administrator actions | `admin_id → users.id` | Audit/support for Settings and reports |

## Aggregate read views

These are PostgreSQL views, not base tables. They are created in `database/04_admin_views.sql` and use invoker permissions/RLS:

- `admin_dashboard_summary`: one-row overview of alumni, event registrations/attendance, active jobs, available yearbooks, pending visits, and engagement points.
- `admin_alumni_directory`: joins account email/active state, alumni profile, points, and achievement level.
- `admin_event_summary`: event records with registration and attendance counts.
- `admin_department_summary`: alumni totals and employment breakdown by college/department.

All four views filter to administrators using `public.is_admin()`.

## Data that is intentionally not modeled

The supplied Chapter 1–3 scope excludes payment gateways, donation processing, and institutional financial-system integration. The database therefore has no payments, donations, or finance tables. The yearbook table tracks status/availability only and stores no page scans or digital reproductions.
