# AlumniConnect Database + Admin Dashboard Integration v2

This package rebuilds the AlumniConnect PostgreSQL model and supplies relational infographics plus a concrete connection kit for the React admin dashboard provided earlier.

## Included

- `database/` — ordered Supabase PostgreSQL scripts for 20 related tables, auth/profile synchronization, triggers, RLS policies, and admin views.
- `diagrams/` — four editable Graphviz sources (`.dot`), rendered PNG infographics, and SVG copies.
- `docs/` — relationship guide, data dictionary, and step-by-step admin dashboard integration instructions.
- `admin-dashboard/` — a copy of the supplied React dashboard with Vite setup, environment template, Supabase Auth helper, bearer-token API client, admin service layer, and data-binding examples.
- `backend/` — Node/Express admin API route module, JWT and admin-role middleware, optional FCM sender, and a small runnable admin-only API server.

## Architecture

React Native alumni app and React.js admin portal → Node.js/Express API → Supabase Auth + PostgreSQL/RLS. Firebase Cloud Messaging is used by the backend to send push alerts when announcements/events are published and Firebase credentials are configured.

## Database scripts

For a new Supabase project, run the following in the SQL Editor in this order:

1. `database/01_schema.sql`
2. `database/02_functions_triggers.sql`
3. `database/03_rls_policies.sql`
4. `database/04_admin_views.sql`

If upgrading the earlier AlumniConnect v1 schema, back up the database and run `database/00_upgrade_from_previous_v1.sql` first. Do not run that optional upgrade script on a new/empty Supabase project.

After a staff account has registered, use `database/05_promote_admin_template.sql` as the role-promotion template. Replace the email before executing. Verify with `database/06_smoke_test_queries.sql`.

See [Database Relationships](docs/DATABASE_RELATIONSHIPS.md), [Table Dictionary](docs/TABLE_DICTIONARY.md), and [Admin Dashboard Connection Guide](docs/ADMIN_DASHBOARD_CONNECTION_GUIDE.md).

## Start the included admin dashboard

```bash
cd admin-dashboard
cp .env.example .env
# Fill VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_BASE_URL
npm install
npm run dev
```

## Start the included Node admin API

```bash
cd backend
cp .env.example .env
# Fill SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
npm install
npm run dev
```

The standalone server exposes the admin API and health check. To keep mobile and web services on one shared API, mount `backend/src/routes/admin.ts` into your existing Node API as described in the connection guide.

## Important connection notes

- The supplied `admin-dashboard/src/App.jsx` remains the original visual UI and currently uses demo login and in-memory sample arrays. The included connector code is a starting data layer; the page components must be changed to call `adminService` to display live database rows.
- The existing demo login accepts any non-empty credentials. Replace it with `loginAdmin()` from `src/lib/adminAuth.js` before using a real database.
- The admin Add Alumni modal needs an email field because alumni profiles are tied to Supabase Auth accounts. The included API uses Supabase Auth invitation to create that account/profile relationship.
- Never place `SUPABASE_SERVICE_ROLE_KEY` or Firebase service-account credentials in the browser/mobile `.env`.
- The point system does not assume award values or thresholds. Configure these with the Alumni Office.
- The UI's donations/payment area is not modeled because the Chapter 1–3 scope excludes financial integration. Replace the donations dashboard tile with a supported operational metric.

## Validation status

The folder contents and ZIP packaging are checked in the creation environment. SQL was not executed against a live Supabase project, and npm dependency installation/build was not run against the network here. Test the SQL on a development Supabase project, then validate RLS with separate alumni/admin accounts before production data migration.
