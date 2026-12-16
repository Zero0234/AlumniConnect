# AlumniConnect — Admin Dashboard, Mobile App, APIs, and Supabase

AlumniConnect is a mobile-based alumni information and engagement system for Columban College Inc. The repository contains four independently installed applications/services:

- **Admin dashboard:** React 18 + Vite, served locally on port `5173`.
- **Admin API:** Node.js + Express, served locally on port `4001`.
- **Mobile API:** Node.js + Express, served locally on port `4000`.
- **Mobile app:** React Native + Expo. In this repository, `mobile-app/` is the Expo project directory; there is no separate top-level `expo/` project.
- **Database:** Supabase Auth and PostgreSQL, with SQL scripts in `database/`.
- **Push notifications:** Firebase Cloud Messaging (FCM), optional until Firebase credentials and mobile device-token setup are configured.

The admin dashboard and mobile app are separate clients. They use different APIs and different environment files. Do not combine their `.env` values into one file.

---

## 1. Requirements

Install the following on your development computer:

- Node.js `22.13` or newer.
- npm (included with Node.js).
- Git (optional, for source control).
- A Supabase project.
- Expo Go or an Android/iOS development build for mobile testing.

The project has separate `package.json` and `package-lock.json` files in each application directory. Install dependencies separately in each directory with `npm ci`. There is no single root-level npm install for this repository.

### Restore deleted `node_modules` folders

Deleting `node_modules` is safe. The lock files are retained. Run `npm ci` from each of these four directories:

```powershell
cd admin-dashboard
npm ci

cd ..\backend\admin-api
npm ci

cd ..\mobile-api
npm ci

cd ..\..\mobile-app
npm ci
```

Run each pair of commands in the directory shown. If a terminal is already in a different directory, use the full path to the repository instead of assuming the current location.

---

## 2. Supabase database setup

Open the Supabase project, select **SQL Editor**, and use the main Database Admin v2 scripts in this order for a new database:

1. `database/01_schema.sql`
2. `database/02_functions_triggers.sql`
3. `database/03_rls_policies.sql`
4. `database/04_admin_views.sql`

These create the application tables, helper functions and Auth triggers, Row Level Security (RLS) policies, and admin read views.

### Mobile registration fields

The mobile registration UI also uses `username`, `gender`, `student_number`, and `education_status`. After the four core Database Admin v2 scripts above, run these additive migrations in order when those columns are not already present:

1. `database/supabase/migrations/signup_profile_fields.sql`
2. `database/supabase/migrations/education_status.sql`

**Do not run `database/supabase/migrations/initial_schema.sql` on top of the Database Admin v2 schema.** It is the older mobile-app baseline schema, not an additional migration for a database already created with `database/01_schema.sql`.

If the Database Admin v2 scripts are already installed in your Supabase project, do not drop or recreate the tables. Check whether the additional mobile registration columns are present before running the two additive migrations. Back up an existing database before making schema changes.

### Optional sample reference data

`database/supabase/seed/seed.sql` inserts sample yearbook availability rows for batches 2024, 2023, and 2020. It uses `ON CONFLICT DO UPDATE`, so it can overwrite those batch-year records. Run it only in a development/test database or when overwriting those exact rows is intended.

### Create or promote the administrator account

1. Register or invite the authorized staff member through Supabase Auth so an `auth.users` record exists.
2. Confirm the Auth trigger created the matching `public.users` row.
3. Open `database/05_promote_admin_template.sql` and replace the example email with the staff member's actual email.
4. Run the edited script in Supabase SQL Editor.
5. Confirm that the account has `role = 'admin'` and `is_active = true` in `public.users`.

Public alumni registration must not allow a user to choose the `admin` role. The database trigger creates new public application users as `alumni`.

### Database verification

Run `database/06_smoke_test_queries.sql` in Supabase SQL Editor to inspect the expected tables, RLS status, Auth trigger, admin views, and summary data. These are verification queries; they do not seed alumni records.

---

## 3. Environment files — create four separate files

The archive intentionally does not contain real `.env` files or credentials. Create each `.env` beside the `package.json` in its own project directory. The repository includes matching `.env.example` templates; copy each one to `.env`, then replace every placeholder with values from the **same Supabase project**.

### A. Admin dashboard

File path: `admin-dashboard/.env`

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_LEGACY_ANON_KEY
VITE_API_BASE_URL=http://localhost:4001/api
```

The dashboard reads these exact `VITE_` variable names. The value for `VITE_SUPABASE_ANON_KEY` may be the Supabase Publishable key (`sb_publishable_...`) or the legacy anon key from the same project.

### B. Admin API

File path: `backend/admin-api/.env`

```env
PORT=4001
WEB_ORIGIN=http://localhost:5173
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_LEGACY_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SECRET_OR_LEGACY_SERVICE_ROLE_KEY
ALUMNI_INVITE_REDIRECT_URL=
FIREBASE_SERVICE_ACCOUNT_JSON=
```

Important:

- The admin API must use port `4001` because the dashboard's default API URL points to `http://localhost:4001/api`.
- `SUPABASE_ANON_KEY` is used by the authentication middleware to validate the signed-in dashboard user's access token. A Publishable key or legacy anon key may be used here.
- `SUPABASE_SERVICE_ROLE_KEY` is used server-side by the admin invitation endpoint (`auth.admin.inviteUserByEmail`). Use the Supabase Secret key (`sb_secret_...`) or the legacy `service_role` key from the **same project**. Never use the Publishable/anon key in this variable.
- `ALUMNI_INVITE_REDIRECT_URL` is optional. Set it only to a real invitation/callback URL that is configured in Supabase **Authentication → URL Configuration** and handled by the application. It may be left blank while that flow is not configured.
- `FIREBASE_SERVICE_ACCOUNT_JSON` is optional. Leave it blank until FCM is configured. If configured, it must contain the Firebase service-account JSON expected by the backend.

### C. Mobile API

File path: `backend/mobile-api/.env`

```env
PORT=4000
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_LEGACY_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SECRET_OR_LEGACY_SERVICE_ROLE_KEY
FIREBASE_SERVICE_ACCOUNT_JSON=
```

The mobile API accepts `SUPABASE_PUBLISHABLE_KEY` or `SUPABASE_ANON_KEY`. The Service/Secret key is used only for trusted server-side account lookups, such as resolving a username or unique full name to an email address. It must never be copied into the mobile app or dashboard. If username/full-name login is not needed, the mobile API can still support email login without this optional server-side lookup key.

### D. Expo mobile app

File path: `mobile-app/.env`

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_LEGACY_ANON_KEY
EXPO_PUBLIC_API_URL=http://localhost:4000/api
```

`mobile-app/` is the Expo project in this archive; it is the directory containing `app.json` and the mobile `package.json`. Put the Expo `.env` in that directory. Do not put the Service/Secret key in any `EXPO_PUBLIC_` variable: Expo exposes these values to the client app.

Change `EXPO_PUBLIC_API_URL` depending on where the Expo app runs:

- iOS simulator or local web testing: usually `http://localhost:4000/api`.
- Android emulator: `http://10.0.2.2:4000/api`.
- Physical phone: use the computer's LAN IP address, for example `http://192.168.1.20:4000/api`. The phone and computer must be on the same reachable network.

If your local workspace has a folder named `expo/` separate from `mobile-app/`, place Expo's `.env` in the actual Expo application root — the folder that contains the `app.json` and `package.json` used by the running app. The uploaded project archive contains only `mobile-app/` as the Expo app.

### Copy the templates to `.env` (Windows PowerShell)

Run from the repository root:

```powershell
Copy-Item admin-dashboard/.env.example admin-dashboard/.env
Copy-Item backend/admin-api/.env.example backend/admin-api/.env
Copy-Item backend/mobile-api/.env.example backend/mobile-api/.env
Copy-Item mobile-app/.env.example mobile-app/.env
```

Then edit each `.env` file and replace the placeholders. Do not paste the same key into every variable: use the Publishable/anon key for client authentication, and the Secret/legacy service-role key only for server-side operations.

---

## 4. Install and run the four projects

Open four VS Code terminals. Run one service in each terminal and keep the terminals open while testing.

### Terminal 1 — Admin API (port 4001)

```powershell
cd backend/admin-api
npm ci
npm run dev
```

Health check: `http://localhost:4001/api/health`  
Expected service name: `AlumniConnect Admin API`.

### Terminal 2 — Mobile API (port 4000)

```powershell
cd backend/mobile-api
npm ci
npm run dev
```

Health check: `http://localhost:4000/api/health`  
Expected service name: `AlumniConnect API`.

### Terminal 3 — Admin dashboard (Vite, port 5173)

```powershell
cd admin-dashboard
npm ci
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

### Terminal 4 — Expo mobile app

```powershell
cd mobile-app
npm ci
npx expo start -c
```

The `-c` flag clears Metro's cache after environment changes. Scan the QR code with Expo Go or use the emulator options shown by Expo. Native builds may require additional platform tooling.

**Port summary:**

| Project | Port | Local URL |
|---|---:|---|
| Admin dashboard | 5173 | `http://localhost:5173` |
| Admin API | 4001 | `http://localhost:4001/api` |
| Mobile API | 4000 | `http://localhost:4000/api` |
| Expo Metro | Varies | URL printed by Expo |

Do not run both APIs on the same port. The dashboard must point to port `4001`; the Expo mobile app must point to port `4000` (or the appropriate emulator/phone address).

---

## 5. How authentication and the invitation route work

### Admin dashboard requests

1. The dashboard signs in using Supabase Auth with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. `admin-dashboard/src/lib/apiClient.js` reads the signed-in Supabase session and sends its access token as `Authorization: Bearer <access_token>` to the Admin API.
3. The Admin API validates that token using `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `backend/admin-api/.env`.
4. The Admin API checks that the matching `public.users` row has `role = 'admin'` and `is_active = true`.
5. Only after those checks does the Admin API use `SUPABASE_SERVICE_ROLE_KEY` for the privileged Auth invitation operation.

The two backend keys have different purposes. A wrong Publishable/anon key can cause the user-token validation step to fail. A wrong Secret/service-role key can cause the invitation call to fail with a Supabase Auth `Invalid API key` response. Both keys and the URL must belong to the same Supabase project.

### Alumni invitation workflow

The admin dashboard calls `POST /api/admin/alumni/invite`. The Admin API uses Supabase Auth Admin `inviteUserByEmail`, passing the profile fields as Auth user metadata. The database Auth trigger then creates the corresponding `public.users`, initial `user_points`, and `alumni_profiles` records. The new user's application role is `alumni`, never `admin`.

The invitation does not set a password on behalf of the alumnus. The invited person completes the Auth invitation process using the configured redirect/callback flow.

### Troubleshooting invitation errors

| Result | Likely check |
|---|---|
| `401` with response `{"message":"Invalid API key"}` | Check `SUPABASE_SERVICE_ROLE_KEY` in `backend/admin-api/.env`; use the Secret/legacy service-role key from the same project as `SUPABASE_URL`. Restart the Admin API after editing `.env`. |
| `401` with `Invalid or expired access token` | Check that dashboard and Admin API use the same project URL and corresponding Publishable/anon key; sign out and sign in again to refresh the session. |
| `401` with `Missing Bearer access token` | Check the dashboard Supabase session and `Authorization` header sent by `apiClient.js`. |
| `403` with `Administrator role required` | Check `public.users.role` and `is_active` for the signed-in Auth UUID. |
| `500` with `SUPABASE_SERVICE_ROLE_KEY is missing` | Add the key to `backend/admin-api/.env` and restart the Admin API. |

When debugging, inspect **Developer Tools → Network → the failed request → Response**. The response body is more informative than the status code alone. Never share the actual key values in screenshots or chat.

---

## 6. API endpoints

### Admin API (`http://localhost:4001/api`)

All `/admin/*` routes require a valid Supabase Auth access token and an active administrator account.

| Method | Route | Purpose |
|---|---|---|
| GET | `/admin/me` | Validate admin session and role |
| GET | `/admin/dashboard` | Dashboard summary, upcoming events, recent alumni |
| GET | `/admin/alumni` | Search, filter, and paginate the alumni directory |
| POST | `/admin/alumni/invite` | Invite an alumni account through Supabase Auth |
| PATCH | `/admin/alumni/:id` | Update or verify an alumni profile |
| GET / POST / PATCH | `/admin/events`, `/admin/events/:id` | Manage events |
| GET / PATCH | `/admin/visit-logs`, `/admin/visit-logs/:id` | Manage visit logs |
| GET | `/admin/engagement` | Read points, levels, badges, rewards, and redemptions |
| POST | `/admin/points` | Add a points ledger transaction |
| PATCH | `/admin/reward-redemptions/:id` | Process a reward redemption |
| GET / POST / PATCH | `/admin/announcements`, `/admin/announcements/:id` | Manage announcements |
| GET / PUT | `/admin/yearbooks`, `/admin/yearbooks/:batchYear` | Manage yearbook availability |
| GET / POST / PATCH | `/admin/jobs`, `/admin/jobs/:id` | Manage job opportunities |
| GET | `/admin/reports/overview` | Read supported report summaries |
| GET | `/admin/conversations` | List conversations |
| GET / POST | `/admin/conversations/:id/messages` | Read/send a conversation message |
| GET / PUT | `/admin/settings`, `/admin/settings/:key` | Read/update app settings |

### Mobile API (`http://localhost:4000/api`)

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | API health check |
| POST | `/auth/login` | Login by email, username, or uniquely matching full name plus password |
| GET / PATCH | `/me/profile` | Read/update signed-in alumni profile |
| GET | `/announcements` | Read published announcements |
| GET | `/events` | Read published events and registration state |
| POST | `/events/:id/register` | Register for an event |
| GET | `/jobs` | Read active job opportunities |
| GET | `/yearbooks` | Read yearbook availability |
| GET | `/me/engagement` | Read points, levels, badges, and rewards |
| POST | `/me/reward-redemptions` | Request a reward redemption |
| GET / POST | `/me/messages` | Read/send Alumni Office messages |
| POST | `/me/device-token` | Register/update a push-notification device token |
| POST | `/admin/announcements` | Admin-only announcement publishing endpoint |
| POST | `/admin/events` | Admin-only event publishing endpoint |

All mobile routes except `/health` and `/auth/login` require `Authorization: Bearer <Supabase access token>`. The `/admin/*` routes on the Mobile API additionally require an active administrator.

---

## 7. Firebase Cloud Messaging (optional)

The APIs contain Firebase Admin notification hooks. Push notifications require additional setup and are not required to test basic database reads/writes:

1. Create/configure the Firebase project and register the mobile app identifiers.
2. Add the required native Firebase configuration to the Expo development build.
3. Implement/register the device token flow from the mobile app.
4. Configure `FIREBASE_SERVICE_ACCOUNT_JSON` in the backend `.env` files that send notifications.
5. Ensure device tokens are being stored in `public.device_tokens`.

Leave `FIREBASE_SERVICE_ACCOUNT_JSON` blank until this is configured. Do not put Firebase service-account credentials in the mobile app or dashboard.

---

## 8. Project scope notes

- Yearbooks track physical availability only; the app does not provide digital yearbook pages for viewing or downloading.
- The project scope excludes integrated payments/donations and direct integration with external social-media/career-service platforms. Do not present payment or donation UI as a working database feature.
- The mobile app currently includes local mock-data fallbacks when the API is not configured or no token is available. Those fallback records are for UI preview only and are not saved to Supabase. Verify the API URL and network response when testing database-backed behavior.
- Exact points awarded per activity, achievement-level thresholds, badge criteria, and reward redemption rules must be confirmed by the Alumni Office before production values are configured.
- The application depends on network access for Supabase-backed functionality.

---

## 9. Project structure

```text
Alumni Connect/
├── admin-dashboard/                 # React + Vite administrator portal
│   ├── .env
│   ├── package.json
│   └── src/
│       ├── App.jsx
│       ├── lib/                     # Supabase Auth and API client
│       ├── services/                # adminService.js
│       └── examples/                # adapters and examples
├── backend/
│   ├── admin-api/                  # Admin API (port 4001)
│   │   ├── .env
│   │   ├── package.json
│   │   └── src/
│   └── mobile-api/                 # Mobile API (port 4000)
│       ├── .env
│       ├── package.json
│       └── src/
├── mobile-app/                     # Expo React Native project
│   ├── .env
│   ├── app.json
│   ├── package.json
│   └── src/
├── database/                       # Main SQL scripts and mobile migrations
│   ├── 01_schema.sql
│   ├── 02_functions_triggers.sql
│   ├── 03_rls_policies.sql
│   ├── 04_admin_views.sql
│   ├── 05_promote_admin_template.sql
│   ├── 06_smoke_test_queries.sql
│   └── supabase/
└── docs/                            # Database and dashboard connection guides
```

---

## 10. Security reminders

- Never commit `.env` files, Supabase Secret/service-role keys, Firebase service-account JSON, or other private credentials.
- The Supabase Publishable/anon key is intended for client-side initialization when protected by RLS. The Secret/service-role key is server-side only and bypasses RLS; keep it exclusively in backend `.env` files.
- Do not prefix a secret key with `VITE_` or `EXPO_PUBLIC_`.
- Do not disable RLS to make an API request work. Fix the authenticated user's role, token, grants, and policies instead.
- Keep `.env` files free of real credentials.
