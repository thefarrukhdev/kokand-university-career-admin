# Kokand University — Karyera Markazi Admin CRM

Admin CRM panel for managing **Kokand University** job vacancies, candidate applications (`subscriptions`), and system administrators (`admin` / `super_admin`).

- **Production URL**: `https://admin.kualumni.uz` (Cloudflare Pages)
- **Public Portal**: `https://www.kualumni.uz`
- **Backend API**: NestJS + TypeORM + PostgreSQL

## Tech Stack

- **UI**: React 18, TypeScript 5.8, Vite 5, Tailwind CSS, Radix UI (`shadcn/ui`), Recharts
- **State & HTTP**: TanStack React Query v5, Axios (with automatic cold-start retry for Railway App Sleep)
- **Validation**: React Hook Form + Zod
- **Package Manager**: `pnpm` (`pnpm@12.6.0`)

## Environment Variables

Copy `.env.example` to `.env` for local configuration:

```bash
cp .env.example .env
```

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_BASE_URL` | No | `https://univer-production.up.railway.app` | Backend REST API origin |

## Commands

```bash
pnpm install --frozen-lockfile
pnpm dev          # Start local dev server (http://localhost:8080)
pnpm lint         # Run ESLint
pnpm typecheck    # Run TypeScript check
pnpm test         # Run unit tests (Vitest)
pnpm build        # Production build (dist/)
```

## Security & Headers

Security headers (CSP, HSTS, `X-Frame-Options: DENY`, `X-Robots-Tag: noindex, nofollow`) are configured in `public/_headers` for Cloudflare Pages, narrowly allowing `static.cloudflareinsights.com` / `cloudflareinsights.com` for Cloudflare Web Analytics alongside the configured API origin.
