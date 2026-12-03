# VANTAGE — Student Frontend

Standalone, responsive, accessible React + TypeScript client for the existing
VANTAGE Django REST API. No backend contracts are changed, no payments or admin
features are added, and no secrets are stored in this project.

## Stack

- React 19
- TypeScript
- Vite 8
- React Router 7
- `@playwright/test` (E2E, already installed)
- No UI or HTTP library dependencies

## Prerequisites

- Node.js 20+ (this project was verified on Node 24)
- npm
- The existing VANTAGE Django backend (`.venv` already present in the parent
  directory)
- No new packages need to be installed for development or testing

## Run locally

1. Start the Django API on `127.0.0.1:8000`:

```powershell
# from repo root
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000 --noreload
```

Do not add `DATABASE_URL` or other secrets to any file; the backend reads the
already-configured environment itself.

2. In another terminal, start the frontend:

```powershell
cd frontend
npm run dev
```

Open `http://127.0.0.1:5173`.

## Development proxy / production origin

During development, Vite serves the SPA on `http://127.0.0.1:5173` and proxies
`/api/*` to `http://127.0.0.1:8000` (override with `VITE_API_PROXY_TARGET`).
The page therefore calls a same-origin `/api`, so no CORS middleware is added
to Django.

For production, serve `dist/` and reverse-proxy `/api` to the Django service
on the same host. Alternatively, set `VITE_API_BASE_URL=https://api.example.com/api`
at build time and configure CORS on the backend separately. The application
defaults to `/api` and does not hardcode a production host.

No environment variable is required by the frontend itself. `.env` is never
read or modified by this project.

## Build

```powershell
npm run build
```

Outputs `dist/`.

## Lint

```powershell
npm run lint
```

## Tests

The Playwright suite uses the already-installed `@playwright/test` package and
already-installed Chromium. Nothing is downloaded or installed.

1. Start Django on `127.0.0.1:8000` with an empty `DATABASE_URL` override so it
   uses the local SQLite test database:

```powershell
$env:DATABASE_URL=''
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000 --noreload
```

2. Start Vite on IPv4 `127.0.0.1:5173`:

```powershell
npm run dev -- --port 5173 --strictPort
```

3. Run tests in `frontend/`:

```powershell
npm run test:e2e
```

The suite seeds a temporary, uniquely named `e2e_*` user/`E2E *` dataset on the
local SQLite database and removes it afterward. It is safe to run against local
SQLite only; the seed scripts force `DATABASE_URL=''` so no remote database is
contacted. Back up `db.sqlite3` first if you want extra safety.

If Chromium lives outside the default Playwright location, set
`PLAYWRIGHT_EXECUTABLE_PATH` to an existing browser binary; no browser is
downloaded.

## Scope

Student-facing only. No Admin Dashboard, no payments, no fake production data,
and no backend modifications.
