# Connect the database to the supplied AlumniConnect Admin Dashboard

This guide is written for the supplied React admin portal in `admin-dashboard/`. That source currently contains demo authentication and in-memory sample arrays (`alumniSeed`, `eventsSeed`, `visitsSeed`, `jobsSeed`, and other local sample data). The service files in this package provide the connection layer, but the page components must be switched from those demo states to API results as described below.

## A. Understand the connection path

1. The administrator signs in through Supabase Auth from the React dashboard.
2. The dashboard obtains the Supabase access token and sends it to the Node.js API as `Authorization: Bearer <token>`.
3. Node.js verifies the token, checks `public.users.role = 'admin'`, and performs queries through a request-scoped Supabase client.
4. PostgreSQL Row Level Security remains enabled. The browser never receives the Service Role key.
5. When the admin publishes an announcement or event, the backend can send the Firebase Cloud Messaging notification to active device tokens.

The `backend/src/server.ts` in this package is a small admin API server. If you already have a shared Node API for the mobile app, copy the `routes/admin.ts`, `middleware/auth.ts`, `types/express.d.ts`, and `services/firebase.ts` modules into that server and mount the router as shown in section D. Do not create a second API server unless you intentionally want a separate admin API.

## B. Create or upgrade the Supabase database

### New Supabase project

Run these scripts in the Supabase SQL Editor in this order:

1. `database/01_schema.sql`
2. `database/02_functions_triggers.sql`
3. `database/03_rls_policies.sql`
4. `database/04_admin_views.sql`

### Existing project using the earlier AlumniConnect v1 schema

1. Take a database backup first.
2. Run `database/00_upgrade_from_previous_v1.sql`.
3. Run `database/01_schema.sql` through `database/04_admin_views.sql` in the order above.

The upgrade script is intended for the previous schema included in the earlier AlumniConnect package. Do not run it on a blank project. If your live database has been changed independently, compare its columns and constraints before applying the patch.

### Create the first administrator

1. Register the staff member through Supabase Auth (or the invitation flow after the Node API is running).
2. Find the exact staff email in Authentication → Users.
3. In the SQL Editor, promote only the authorized account:

```sql
update public.users
set role = 'admin', is_active = true
where email = 'authorized.staff@columban.edu.ph';
```

Replace the example email. Public registration always creates `role = 'alumni'`; the role is not accepted from registration metadata. Do not add an administrator option to the public sign-up form.

## C. Start the Node.js admin API

The included API uses the following environment values. Copy `backend/.env.example` to `backend/.env` and fill in real credentials:

```env
PORT=4000
WEB_ORIGIN=http://localhost:5173
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
ALUMNI_INVITE_REDIRECT_URL=http://localhost:5173
FIREBASE_SERVICE_ACCOUNT_JSON=
```

- `SUPABASE_ANON_KEY` is used with each administrator's Bearer JWT. RLS remains active.
- `SUPABASE_SERVICE_ROLE_KEY` is used only inside the server for `auth.admin.inviteUserByEmail`. It must never be added to the React `.env` or committed to Git.
- `FIREBASE_SERVICE_ACCOUNT_JSON` is optional until FCM is configured. Keep the JSON server-side only.
- Set `WEB_ORIGIN` to your deployed web-admin origin before deployment.

Run:

```bash
cd backend
npm install
npm run dev
```

Check `http://localhost:4000/api/health`. The included server mounts `admin.ts` at `/api/admin`.

### Add the routes to your existing mobile API instead

Copy these files into your existing Node backend:

- `backend/src/routes/admin.ts`
- `backend/src/middleware/auth.ts`
- `backend/src/types/express.d.ts`
- `backend/src/services/firebase.ts`

Then add this import to the existing server entry file:

```ts
import adminRouter from './routes/admin.js';
```

Mount it after `express.json()` and before the error handler:

```ts
app.use('/api/admin', adminRouter);
```

The `admin.ts` router includes authentication and admin-role middleware itself. Remove or replace the two earlier duplicate admin handlers (`POST /api/admin/announcements` and `POST /api/admin/events`) when merging it, so the old handlers do not shadow the newer routes.

In Supabase Dashboard → Authentication → URL Configuration, add your local web origin (for example `http://localhost:5173`) to the allowed Site URL / Redirect URLs. Add your production web-admin origin before deployment. Choose an email-confirmation setting that matches your test process; when confirmation is enabled, users must confirm their invitation/registration before they can complete sign-in.

## D. Configure the existing React admin dashboard

The prepared dashboard copy is in `admin-dashboard/`. It includes the supplied `App.jsx` and `styles.css`, with Vite setup and reusable connection files.

1. Copy `admin-dashboard/` as your admin web project (or copy its `src/lib`, `src/services`, and `src/examples` files into your current web-admin folder).
2. Copy `admin-dashboard/.env.example` to `admin-dashboard/.env`.
3. Set:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
VITE_API_BASE_URL=http://localhost:4000/api
```

4. Install and start the app:

```bash
cd admin-dashboard
npm install
npm run dev
```

5. Use an authorized administrator email and password. The current demo login in the supplied `App.jsx` accepts any non-empty username/password; it is not secure and must be replaced before using real data.

### Supabase login handler

The reusable helper is already in `src/lib/adminAuth.js`. In `Login`, rename the `username` state to `email`, set the field to `type="email"`, and change the label/placeholder from Username to Email address. Replace the demo submit handler with:

```jsx
import { loginAdmin } from './lib/adminAuth.js';

const submit = async (event) => {
  event.preventDefault();
  setError('');
  try {
    const admin = await loginAdmin(email, password);
    onLogin(admin.email);
  } catch (error) {
    setError(error.message);
  }
};
```

`loginAdmin` signs in with Supabase Auth, then calls `GET /api/admin/me`. It signs the account back out if the account is not an active administrator.

At the top of `App.jsx`, add `useEffect` to the React import and import the auth helpers:

```jsx
import { getCurrentAdmin, logoutAdmin } from './lib/adminAuth.js';
```

In the root `App` component, restore an existing admin session and make logout clear the Supabase session:

```jsx
const [checkingSession, setCheckingSession] = useState(true);

useEffect(() => {
  let active = true;
  getCurrentAdmin()
    .then((admin) => {
      if (active && admin) {
        setUsername(admin.email || 'Administrator');
        setAuthenticated(true);
      }
    })
    .catch((error) => console.error('Could not restore admin session:', error))
    .finally(() => { if (active) setCheckingSession(false); });
  return () => { active = false; };
}, []);

const logout = async () => {
  try { await logoutAdmin(); }
  finally {
    setAuthenticated(false);
    setActive('Dashboard');
    setGlobalSearch('');
  }
};

if (checkingSession) return <div className="session-loading">Checking administrator session…</div>;
```

Keep the existing `login` callback to update the displayed administrator name after `Login` calls `onLogin(admin.email)`.

### How API requests are authenticated

Use `src/lib/apiClient.js` for every backend request. It reads the current Supabase session and sends its access token automatically. Do not fetch the database with a hard-coded password or Service Role key.

Use `src/services/adminService.js` in page components. It exposes functions for dashboard, alumni, events, visits, engagement, announcements, yearbooks, jobs, reports, conversations/messages, and settings.

## E. Connect each existing dashboard page

The following table maps the existing sidebar page names to the database and included service method.

| Existing dashboard page | Database / read view | Service function |
|---|---|---|
| Dashboard | `admin_dashboard_summary`, `admin_event_summary`, `admin_alumni_directory` | `adminService.dashboard()` |
| Alumni Records | `admin_alumni_directory`, `users`, `alumni_profiles` | `adminService.alumni.list()` |
| Event Management | `events`, `event_registrations`, `admin_event_summary` | `adminService.events.list()` |
| Visit Log | `visit_logs`, `users`, `alumni_profiles` | `adminService.visits.list()` |
| Engagement Points | `user_points`, `point_transactions`, `achievement_levels`, `badges`, `user_badges`, `rewards`, `reward_redemptions` | `adminService.engagement.get()` |
| Announcements | `announcements` | `adminService.announcements.list()` |
| Yearbook Availability | `yearbooks` | `adminService.yearbooks.list()` |
| Job Opportunities | `job_opportunities` | `adminService.jobs.list()` |
| Reports & Analytics | `admin_dashboard_summary`, `admin_department_summary`, `visit_logs`, engagement tables | `adminService.reports()` |
| Messages | `conversations`, `messages`, `users`, `alumni_profiles` | `adminService.messages.conversations()` / `.thread()` |
| Settings | `app_settings`, `admin_audit_logs` | `adminService.settings.list()` / `.save()` |

### Example: load Alumni Records from PostgreSQL

A complete example hook is in `src/examples/AlumniRecordsDataBinding.jsx`. In the current `AlumniRecords` function, replace the demo initialization:

```jsx
const [records, setRecords] = useState(alumniSeed);
```

with a fetch using the included service (or the `useAlumniRecords` example hook):

```jsx
const [records, setRecords] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState('');

useEffect(() => {
  adminService.alumni.list({ search, batch_year: batch, employment_status: filter === 'All' ? '' : filter })
    .then(({ data }) => setRecords(data || []))
    .catch((err) => setError(err.message))
    .finally(() => setLoading(false));
}, [search, batch, filter]);
```

The current UI uses array rows. `src/examples/viewAdapters.js` includes `toAlumniRow()` to convert normalized database records to that format. Longer term, change the table to use named object fields rather than index positions.

### Add an alumnus from the admin page

The current Add Alumni form contains name and course but no email. A profile belongs to an authenticated account (`alumni_profiles.id → users.id → auth.users.id`), so the admin form must collect at least:

- Email address
- First name and last name
- Batch year
- Degree program
- Optional college/department

Then call:

```js
await adminService.alumni.invite({
  email,
  first_name,
  last_name,
  batch_year: Number(batch_year),
  degree_program,
  college_department,
});
```

The Node API sends the Supabase Auth invitation. The database trigger creates the `public.users` row and the initial `alumni_profiles` row from the invitation metadata. The role remains `alumni`.

### Connect the other pages

Use the corresponding `adminService` method and remove the page's demo `useState(seedArray)` values. Keep loading, error, empty, and success states in the React page.

- **Event Management:** The create form must collect `event_date` and `venue` in addition to title and description. Use `adminService.events.create()`. Registration counts come from `admin_event_summary`.
- **Visit Log:** Use `adminService.visits.create()` with `purpose`, `user_id` or `visitor_name`, `office`, `visit_time`, `status`, and optional `notes`.
- **Engagement Points:** Do not edit `user_points.total_points` directly. Add a `point_transactions` row using `adminService.engagement.awardPoints({ user_id, points_delta, activity_type, description })`; the trigger recalculates the balance.
- **Announcements:** Create/publish with `adminService.announcements.create()`. The Node API attempts FCM delivery when the row is published and FCM credentials are configured.
- **Yearbook Availability:** Use `adminService.yearbooks.save(batchYear, { title, is_available, copies_available, remarks, pickup_instructions })`.
- **Job Opportunities:** Use `adminService.jobs.create()` with `title`, `company_name`, `job_type`, and `description`; location, contact email, application URL, salary range, and expiry are optional.
- **Reports & Analytics:** Replace chart constants with the aggregate views. Keep this to basic system summaries that are supported by the project's scope.
- **Messages:** Load a conversation list, then request its message thread. Send replies through `adminService.messages.send(conversationId, body)`.
- **Settings:** Save individual settings through `adminService.settings.save(key, jsonValue, description)`.

## F. Align demo-only UI content with the project scope

The supplied UI contains a Donations statistic and a Payment Information settings section. The Chapter 1–3 scope/limitations exclude payment gateways, donation processing, and integration with the institution's financial systems. No donation or payment table is included in this database. Replace the Donations card with a supported metric (for example, **Active Job Listings** or **Yearbooks Available**) and hide/disable Payment Information in the settings navigation.

The paper also limits yearbooks to availability information; this schema stores batch, availability, copy count, and pickup notes only. It does not store scans or full digital yearbook pages.

## G. API routes supplied in `backend/src/routes/admin.ts`

All routes below require a valid Supabase Auth JWT and an active `admin` role.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/admin/me` | Validate admin session |
| GET | `/api/admin/dashboard` | Main dashboard metrics, events, recent alumni |
| GET | `/api/admin/alumni` | Search/filter/paginate alumni directory |
| POST | `/api/admin/alumni/invite` | Invite a new alumni account and initialize its profile |
| PATCH | `/api/admin/alumni/:id` | Update/verify alumni profile |
| GET / POST / PATCH | `/api/admin/events` and `/api/admin/events/:id` | Event management and registration counts |
| GET / POST / PATCH | `/api/admin/visit-logs` and `/api/admin/visit-logs/:id` | Visit log management |
| GET | `/api/admin/engagement` | Leaderboard, points history, badges, levels, rewards, redemptions |
| POST | `/api/admin/points` | Add a point ledger transaction |
| PATCH | `/api/admin/reward-redemptions/:id` | Process reward request |
| GET / POST / PATCH | `/api/admin/announcements` and `/api/admin/announcements/:id` | Announcement management; FCM on publish |
| GET / PUT | `/api/admin/yearbooks` and `/api/admin/yearbooks/:batchYear` | Yearbook availability |
| GET / POST / PATCH | `/api/admin/jobs` and `/api/admin/jobs/:id` | Job opportunity management |
| GET | `/api/admin/reports/overview` | Aggregate reporting data |
| GET | `/api/admin/conversations` | Conversation list |
| GET / POST | `/api/admin/conversations/:id/messages` | Message thread and replies |
| GET / PUT | `/api/admin/settings` and `/api/admin/settings/:key` | System settings |

## H. Final connection checklist

- [ ] Database scripts completed in the correct order.
- [ ] Auth trigger creates `public.users` and `user_points` rows.
- [ ] First authorized staff account promoted to `admin`.
- [ ] Backend `.env` contains Supabase URL and anon key.
- [ ] Service Role key is on the backend only.
- [ ] Node server mounts `adminRouter` at `/api/admin`.
- [ ] Admin `.env` contains Supabase URL, anon key, and API base URL.
- [ ] Demo login replaced with Supabase Auth.
- [ ] Seed arrays replaced page-by-page with `adminService` calls.
- [ ] Donations/payment UI removed or relabeled to stay within project scope.
- [ ] FCM project, native app configuration, and service account are configured before push notifications are expected to work.
- [ ] Test alumni and admin roles separately to verify RLS.
