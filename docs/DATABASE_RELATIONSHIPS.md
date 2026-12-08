# AlumniConnect v2 — Database Relationships

This document describes the relational model in `database/01_schema.sql`. The database uses PostgreSQL through Supabase. Supabase Auth stores credentials and sessions; `public.users` stores the application role and links each authenticated UUID to the application's relational records.

## 1. Core identity and alumni record

- `auth.users` **1 — 1** `public.users`: the Supabase Auth UUID is reused as `public.users.id`.
- `public.users` **1 — 1** `alumni_profiles`: `alumni_profiles.id` is both its primary key and a foreign key to `users.id`.
- `users` **1 — many** `announcements`: `announcements.author_id` records the administrator who authored the announcement.
- `users` **1 — many** `events`: `events.created_by` records the event creator.
- `users` **1 — many** `job_opportunities`: `posted_by` records who posted the listing.
- `users` **1 — many** `yearbooks`: `updated_by` records who last changed the yearbook status.

The alumni profile holds name, contact, batch year, degree program, college/department, employment information, and verification fields. Email and account role stay in `users` rather than being duplicated in the profile row.

## 2. Events and registration

- `users` **many — many** `events` through `event_registrations`.
- Each registration row has an `event_id` FK and a `user_id` FK.
- `UNIQUE(event_id, user_id)` prevents one account from registering for the same event more than once.
- `status` distinguishes registered, cancelled, attended, not attended, and waitlisted records.

The admin event summary view counts registrations and attendance per event.

## 3. Engagement, points, badges, and rewards

- `users` **1 — 1** `user_points`: one cached point balance per account.
- `users` **1 — many** `point_transactions`: the ledger stores every positive or negative point entry.
- `achievement_levels` **1 — many** `user_points`: the optional level FK identifies the currently achieved level.
- `users` **many — many** `badges` through `user_badges`.
- `users` **many — many** `rewards` through `reward_redemptions`.

`user_points.total_points` is recalculated from `point_transactions`; do not update the balance directly from React. The point threshold and reward costs are intentionally administrator-configurable. The planning materials do not define the approved point-award values, badge conditions, or level thresholds, so the SQL does not seed invented scoring rules.

`point_transactions.reference_type` and `reference_id` are an optional polymorphic reference pair. They can describe a related event or redemption, but `reference_id` is not a conventional foreign key because it can refer to different entity types.

## 4. Messaging and device notifications

- `users` **1 — many** `conversations` as the alumni owner.
- An optional `assigned_admin_id` links a conversation to a staff account.
- `conversations` **1 — many** `messages`.
- `users` **1 — many** `messages` through `sender_id`.
- `users` **1 — many** `device_tokens` for multiple phones/tablets.

FCM credentials stay on the Node.js server. The device-token table stores tokens only; it does not store Firebase service-account secrets.

## 5. Visit logs and administration

- `users` **1 — many** `visit_logs` as an identified visitor; `user_id` can be null for a visitor without a registered account.
- `users` **1 — many** `visit_logs` through `logged_by` to identify the staff member who recorded the visit.
- `users` **1 — many** `app_settings` through `updated_by`.
- `users` **1 — many** `admin_audit_logs` through `admin_id`.

## Diagram legend

- **PK** = primary key
- **FK** = foreign key
- **1 — 1** = one-to-one
- **1 — many** = one-to-many
- **many — many** = represented by a bridge/junction table

## Rendered relationship infographics

### Core records and content

![Core records ERD](../diagrams/01_core_records_erd.png)

### Engagement, messaging, devices, and audit

![Engagement and communication ERD](../diagrams/02_engagement_communication_erd.png)

### Admin dashboard page-to-data mapping

![Admin dashboard table mapping](../diagrams/03_admin_dashboard_mapping.png)

### Overall system connection flow

![System connection flow](../diagrams/04_system_connection_flow.png)

Editable `.dot` source files and SVG copies are also included in `diagrams/`.
