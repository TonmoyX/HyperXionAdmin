# HyperXion — Admin Control Center (`AdminHyp`)

Next.js 15 · TanStack Query · React Hook Form. Served under `/admin`. Manages everything stored in the **PostgreSQL database via the backend API** (`BackendHyp`): planets, media, missions, updates, roadmaps, milestones, quizzes, articles, homepage sections, pages, navigation, settings, users, analytics and audit logs.

## Requirements

- Node.js 20+
- `BackendHyp` running (default http://localhost:4000) with a Super Admin created (`npm run db:seed` or `npm run admin:bootstrap` in `BackendHyp`)

## Setup

```bash
cp .env.example .env.local
#   API_INTERNAL_URL=http://localhost:4000/api/v1
#   NEXT_PUBLIC_SITE_URL=http://localhost:3000
npm install
npm run dev            # http://localhost:3001/admin
# production: npm run build && npm start
```

Sign in with the Super Admin email/password from `BackendHyp/.env` (`ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD`), then enable MFA under **System Settings → Security**.

## How it talks to the API

Requests go to `/api/v1` on the admin's own origin and are proxied to the backend (see `next.config.ts`), so the HttpOnly session cookie stays same-origin. Writes send an `X-CSRF-Token`; every action is authorized and audited on the server.

## Scripts

`npm run dev` · `npm run build` · `npm start` · `npm run typecheck` · `npm run lint`
