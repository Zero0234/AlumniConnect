# AlumniConnect Admin UI

A responsive React implementation of the AlumniConnect administrator portal based on the supplied reference screenshots.

## Included screens

- Administrator login
- Admin dashboard
- Alumni records directory
- Event management
- Alumni visit logs
- Engagement points
- Announcements
- Yearbook availability
- Job opportunities
- Reports & analytics
- Messages
- Settings

## Run locally

Requires Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

To create a production build:

```bash
npm run build
npm run preview
```

## Demo access

The login form is prefilled with `Admin` and `alumni123`. This is a frontend demo only; any non-empty username and password will enter the portal. Replace this with your authentication API before deploying.

## Notes

- All displayed alumni, event, message, and reporting data is sample data for the UI demonstration.
- Navigation, sidebar collapse, responsive mobile navigation, sample search/filtering, create-record/event/announcement/job modals, notification/profile menus, message sending, settings toggles, and login are handled client-side.
- Connect the forms and data views to your API/database for production use.
