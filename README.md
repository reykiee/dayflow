# dayflow.
Plan your day. Build your habits. Track your growth.

Requires Node.js 22.22 or newer.

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # type-check + production build

Status: v0.5 (tasks, habits, statistics, focus timer, settings and export). Next: Supabase, PWA.
Data is stored in this browser only (localStorage) until Phase 4 connects Supabase.

## Supabase setup (accounts + sync)
Without this the app still works, but in local mode: data stays in one browser.

1. supabase.com -> New project (pick a region near you) and wait until it is ready.
2. SQL Editor -> New query -> paste `supabase/migrations/0001_init.sql` -> Run. Then do the same with
   `supabase/migrations/0002_task_due_time.sql` (if you ran 0001 earlier, run only 0002).
3. Authentication -> Sign In / Providers -> Email: for personal use, switch off "Confirm email"
   (the built-in email sender has a very small hourly limit). Otherwise confirm via the email you receive.
4. Click **Connect** at the top of the dashboard and copy the Project URL and the publishable key.
5. Copy `.env.example` to `.env.local`, fill in both values, then restart `npm run dev`.

Only the publishable key belongs in this project. Never add a secret or service_role key.
Tests: `npm test`.

## Install it like an app (PWA)
The service worker only exists in the production build:

    npm run build
    npm run preview        # open http://localhost:4173

In Chrome DevTools -> Application you can check the Manifest (installable), Service Workers, and tick "Offline" to try
offline mode (the app opens, shows your last saved data, and changes need internet). Chrome offers "Install app" in the
address bar menu, and Settings -> Install app shows a button when the browser supports it.
On iPhone: Share -> Add to Home Screen.

## Deploy (free hosting)
Vercel, Netlify and Cloudflare Pages all work: build command `npm run build`, output directory `dist`, Node 22.22+.
Add the two environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the host's project settings.
`vercel.json` and `public/_redirects` already make every page address open the app. HTTPS (needed to install the app)
is automatic on these hosts. After the first deploy: Supabase -> Authentication -> URL Configuration -> set Site URL to
your address and add it to Redirect URLs.

## Limits to know
- Offline is read-only: you can open the app and read your last saved data; changes need internet.
- Task reminders and timer alerts work while the app is open or running in the background. A completely closed app
  cannot be woken without a push server, which this project does not include.
- Deadline times are your device's local time.
