# TarHeel Swap

A campus marketplace. Students list textbooks, furniture and tickets, save listings and message sellers.

Built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Supabase (Postgres, Auth, Storage, Realtime) and Drizzle ORM.

## Setup

### 1. Supabase project

1. Create a Supabase project and keep the database password.
2. **Storage → New bucket:** create `listing-images` and `avatars`, both **Public**.
3. **Authentication → Sign In / Providers → Email:** for local testing, turn **Confirm email** off.
   If you keep it on, go to **Authentication → Emails → Confirm signup** and change the link to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`. Then, under **URL Configuration**, set the Site URL to your app's URL.
4. **Integrations → Cron:** enable it (this installs `pg_cron`).

### 2. Environment variables

Copy `.env.example` to `.env.local` and fill it in. The **Connect** button in the Supabase dashboard shows all three values:

| Variable | Where |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / public key |
| `DATABASE_URL` | **Transaction pooler** connection string (port 6543), with your password filled in |

Add the same variables in Vercel (Project → Settings → Environment Variables).

### 3. Database

```bash
npm install
npm run db:migrate   # creates the 7 tables and 2 enums
npm run db:seed      # inserts the categories; safe to run again
```

If `db:migrate` fails on the pooler, run it once with the **Session pooler** URL (port 5432) as `DATABASE_URL`.

Then, in the Supabase **SQL Editor**, run these two files in order:

1. `supabase/policies.sql`: row level security, realtime for `messages`, storage folder policies
2. `supabase/cron.sql`: a daily job that expires listings older than 30 days

### 4. Run

```bash
npm run dev
```

Open http://localhost:3000.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run db:generate` | Generate a migration after editing `db/schema.ts` |
| `npm run db:migrate` | Apply migrations in `drizzle/` |
| `npm run db:seed` | Insert the categories |
| `npm run db:seed-demo -- alice bob` | Add ~20 demo listings (no photos) for two existing usernames; safe to run again |

Both users must have logged in once, so their profiles exist.

## Theme

Dark mode follows the system setting, and the sun/moon button in the nav toggles it. To restyle the app, generate a theme at [tweakcn.com](https://tweakcn.com) and paste its `:root` and `.dark` blocks between the `TWEAKCN THEME START` and `END` markers in `app/globals.css`.

## Deploying

Import the repo in Vercel and add the environment variables. Then add the Vercel URL to **Supabase → Authentication → URL Configuration**: set it as the Site URL and add `https://your-app.vercel.app/**` as a redirect URL.
