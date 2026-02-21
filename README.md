# HireHub ATS

HireHub is a role-based ATS platform built with React and Node/Express.

## Linktree
- Frontend (local): http://localhost:5173
- Backend health: http://localhost:4000/api/health
- Backend state: http://localhost:4000/api/state
- Home: / 
- Resources: /resources
- Jobs: /jobs
- Contacts: /contacts
- Leads: /leads
- Tickets: /tickets
- Reporting: /reporting

## Core Rules Implemented
- Self-registration always creates `resource_manager` users.
- Users cannot pick their role during signup.
- New `deputy` role is available.
- Any user can create tickets.
- Ticket handling is restricted to:
- `admin` (all tickets)
- `deputy` (only tickets assigned by admin)
- Ticket statuses: `Opened`, `In Progress`, `Closed`, `Rejected`.
- Ticket types: email change, title/role/access change, feedback.

## Reporting Behavior
- User-generated reports are visible in admin reporting.
- Admin-generated reports include extracted summaries of all user reports.
- Reports are archived daily.
- Archive is grouped by Year, Month, Day.

## Local Setup
1. Install dependencies:
```bash
npm install
```
2. Start backend + frontend together:
```bash
npm run dev:full
```
3. Or run separately:
```bash
npm run dev:server
npm run dev:client
```
4. Build for production:
```bash
npm run build
```

## Demo Accounts
- alex.rivera@hirehub.com / Admin@1234
- nora.bennett@hirehub.com / Deputy@1234
- sara.khan@hirehub.com / Client@1234
- michael.chen@hirehub.com / Marketing@1234
- lina.fernandez@hirehub.com / Resource@1234

## Deploy to GitHub
1. Initialize repo if needed:
```bash
git init
```
2. Commit your files:
```bash
git add .
git commit -m "Initial HireHub setup"
```
3. Create a repository on GitHub, then connect and push:
```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git branch -M main
git push -u origin main
```

## App Deployment (Optional)
1. Deploy frontend on Vercel using:
- Build command: `npm run build`
- Output directory: `dist`
2. Deploy backend on Render using:
- Start command: `npm run server`
3. Set frontend env var:
- `VITE_API_BASE=https://<your-backend-domain>/api`

## Notes
- There is no `npm run lint` script in this project currently.
