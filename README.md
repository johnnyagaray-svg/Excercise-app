# Muscle House Pro

Full-stack workout, nutrition, and body-metrics tracker with user authentication and PostgreSQL persistence.

## Architecture

- **Frontend:** React 19, Vite, Tailwind CSS v4 (`muscle_house_plan.tsx`, `AuthScreen.tsx`, `use-progress.ts`).
- **Backend:** Express 5 (`server/`) with [Better Auth](https://www.better-auth.com/) for email/password authentication and same-origin HTTP-only cookie sessions.
- **Database:** PostgreSQL (`pg` + SQL migrations in `migrations/`). In local development, if `DATABASE_URL` is unset, `npm.cmd run dev` starts an embedded PostgreSQL instance via PGlite automatically.
- **Serving model:** In development, Vite runs on `http://127.0.0.1:5173` and proxies `/api` requests to Express on `http://127.0.0.1:3000`. In production, Express serves both `/api` and the compiled `dist/` frontend on the same origin.

## Prerequisites

- **Node.js 20+** (Node 24 recommended; matches `@types/node`).
- **Windows PowerShell note:** Use `npm.cmd` instead of `npm` if PowerShell execution policy blocks `npm.ps1`.
- Install dependencies once from a local NTFS directory:

```powershell
npm.cmd install
```

## Local Development

### Option 1: Zero-setup embedded PostgreSQL (default)

When `DATABASE_URL` is unset (no `.env` file needed), the dev runner automatically starts an embedded local PostgreSQL server via PGlite, applies SQL migrations, runs the Express API on `:3000`, and starts Vite on `:5173`:

```powershell
npm.cmd run dev
```

Open `http://127.0.0.1:5173`. When SMTP is not configured in development, password reset links are printed to the server console.

### Option 2: External local PostgreSQL via `.env`

1. Copy the environment template:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Edit `.env` and set `DATABASE_URL` (and a random `BETTER_AUTH_SECRET` of at least 32 characters).
3. Apply migrations and start the dev servers:

   ```powershell
   npm.cmd run db:migrate
   npm.cmd run dev
   ```

> **Note:** Never commit `.env` or `.data/` to version control. Both are ignored in `.gitignore`.

## Database Migrations

- **Development (TypeScript via `tsx`):**

  ```powershell
  npm.cmd run db:migrate
  ```

- **Production (compiled JavaScript in `dist-server/`):**

  ```powershell
  npm run db:migrate:prod
  ```

## Production Build & Local Verification

Run type-checking, build the Vite client (`dist/`) and TypeScript server (`dist-server/`), and start the production server:

```powershell
npm.cmd run build
npm.cmd start
```

Verify the server is healthy by checking `GET /api/health` (for example `http://127.0.0.1:3000/api/health`).

## Deploying to Render

### Option A: Render Blueprint (`render.yaml`)

1. Push this repository to GitHub/GitLab.
2. In the Render dashboard, choose **New + -> Blueprint** and connect the repository. Render reads `render.yaml` to provision:
   - PostgreSQL database `muscle-house-pro-db` (`databaseName: muscle_house_pro`, `user: muscle_house_pro`, `plan: free` — upgrade if you need higher limits or retention beyond the free tier).
   - Node Web Service `muscle-house-pro` (`buildCommand: npm ci --include=dev && npm run build`, `preDeployCommand: npm run db:migrate:prod`, `startCommand: npm start`, `healthCheckPath: /api/health`).
3. In the Web Service's **Environment** tab, fill in the prompted variables:
   - `APP_URL`: your Render service URL, e.g. `https://<service>.onrender.com`
   - `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` (and adjust `SMTP_PORT` / `SMTP_SECURE` if needed) for password reset emails.
   (`NODE_ENV=production`, `DATABASE_SSL=true`, `DATABASE_URL`, and `BETTER_AUTH_SECRET` are configured automatically by `render.yaml`.)

### Option B: Manual Render Setup

1. Create a **PostgreSQL** instance on Render.
2. Create a **Web Service** connected to your repo with:
   - **Build Command:** `npm ci --include=dev && npm run build`
   - **Pre-Deploy Command:** `npm run db:migrate:prod`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Set environment variables:
   - `NODE_ENV=production`
   - `APP_URL=https://<service>.onrender.com`
   - `BETTER_AUTH_SECRET` (random 32+ character secret)
   - `DATABASE_URL` (Internal Database URL from your Render Postgres instance)
   - `DATABASE_SSL=true`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` (for password reset emails)
   - Optional OAuth credentials (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET`, `APPLE_CLIENT_ID` / `APPLE_CLIENT_SECRET` / `APPLE_APP_BUNDLE_IDENTIFIER`)

### Social Sign-In (Google, Facebook, Apple)

Google, Apple, and Facebook sign-in buttons appear automatically on the Sign In and Create Account screens and activate as soon as the corresponding environment variables are set:

| Provider | Required Environment Variables | Redirect / Callback URL |
|---|---|---|
| **Google** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `<APP_URL>/api/auth/callback/google` |
| **Facebook** | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET` | `<APP_URL>/api/auth/callback/facebook` |
| **Apple** | `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET` (plus optional `APPLE_APP_BUNDLE_IDENTIFIER`) | `<APP_URL>/api/auth/callback/apple` |

- Apple Sign In requires a public HTTPS `APP_URL` (such as your Render URL); `https://appleid.apple.com` is automatically added to Better Auth's `trustedOrigins` whenever Apple credentials are configured.

## Admin Console, Internal Database & Excel Reports

### Admin Access (`ADMIN_EMAILS`)

- **Production (`NODE_ENV=production`):** Set `ADMIN_EMAILS` to a comma-separated list of authorized admin emails (case-insensitive). If `ADMIN_EMAILS` is empty in production, no account receives admin privileges.
- **Local Development:** When `ADMIN_EMAILS` is empty, the earliest registered account in PostgreSQL is granted admin access automatically so you can inspect the **Admin & Database** tab right away.

### Internal PostgreSQL Database & Admin Excel Reports Menu

All user accounts, training logs, nutrition choices, body metrics, and custom catalog entries are stored directly in PostgreSQL (`user`, `account`, `user_progress`, `custom_exercises`, `custom_meals`, and `admin_report_exports`).

From **Admin & Database -> Database & Users**, admins can inspect live PostgreSQL KPIs, search the **Users Directory**, and download bilingual (English / Español LATAM) `.xlsx` workbooks from the **Excel Reports Menu** (`GET /api/admin/database/summary` and `GET /api/admin/reports/excel?type=<reportType>&lang=<en|es>`):

1. **`full-database`**: Multi-sheet workbook (`Database Summary`, `Users Directory`, `Workouts & Adherence`, `Nutrition & Protein`, `Body Metrics & Weight`, `Activity & Engagement`, `Custom Exercises`, `Custom Meals`).
2. **`users-directory`**: User profiles, auth providers, language, weights, BMI, protein targets, adherence %, meals logged, and timestamps.
3. **`workouts-adherence`**: Per-user workout totals, adherence %, completed sets, lifted volume (kg), exercise swaps, and granular set-by-set logs.
4. **`nutrition-protein`**: Protein goals, reference body weight, daily/per-meal targets, meals logged, custom meal choices, hydration, and fasting status.
5. **`body-analytics`**: Starting/current/target weights, weight change, BMI, tape measurements, and weekly weigh-in log rows.
6. **`activity-rewards`**: User engagement snapshot (join date, last activity, days since last activity, workouts/meals counts, daily completion estimate).
7. **`catalog`**: Complete built-in (`136`) and custom exercises plus custom meals and the 6-month nutrition/workout schedule overview.

Every report export is recorded in `admin_report_exports` and displayed in **Recent Report Downloads**, and all exported text cells neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).

## One-Time Import of Existing Local `progress.json`

If you have workout data saved from an earlier local-only version in `progress.json`:

1. Start the app and create/sign up your user account first.
2. Run a **dry run** first to preview what will be imported (replace the example values with your own):

   ```powershell
   npm.cmd run import:progress -- --email you@example.com --file "%LOCALAPPDATA%\MuscleHousePro\app-exercise\.data\progress.json" --target-weight 80 --height-cm 175 --dry-run
   ```

3. Remove `--dry-run` to execute the one-time import:

   ```powershell
   npm.cmd run import:progress -- --email you@example.com --file "%LOCALAPPDATA%\MuscleHousePro\app-exercise\.data\progress.json" --target-weight 80 --height-cm 175
   ```

The importer refuses to overwrite if the target account already has saved progress.

## Peptide schedules

The Dashboard and Peptide Library share the same account schedules. Browser-only schedules import when the client next opens either page. Imports leave WhatsApp off.

- **Google Calendar:** Enable the Calendar API, set `GOOGLE_CALENDAR_CLIENT_ID` to a Google web OAuth client ID, and add the deployed app origin under Authorized JavaScript origins. Configure the consent screen for the clients who will use it. Clients choose their Google account when they sync a saved schedule. The app writes a private all-day event or recurring series with a generic title. Sync again after an edit. To remove the calendar event, use its removal action before deleting the app schedule. The existing ICS download can be imported into other calendars.
- **WhatsApp:** In WhatsApp Business, use an approved utility template with no variables, for example “You have a scheduled reminder in Muscle House today. Open the app to review it.” Set `WHATSAPP_API_VERSION`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_REMINDER_TEMPLATE`, and `WHATSAPP_TEMPLATE_LANGUAGE` on the server. The template name and locale must match the approved template. Clients opt in for each schedule, specify their own number and choose a reminder time in the displayed time zone. Disabling WhatsApp or deleting the schedule cancels pending messages. An accepted request indicates provider acceptance, since delivery is ascertained by WhatsApp.
- The reminder service requires an always-on Node process and the PostgreSQL migration. The Render free web service can sleep when idle. It is unsuitable for timely reminders when clients are offline. Set the provider credentials only in the intended deployment environment.
