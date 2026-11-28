# Deployment and operations

## Current deployment

The application uses a React/Vite frontend, an Express API, and a database selected by the backend. MySQL remains the default; PostgreSQL is supported as an alternate runtime database.

The frontend and API are separate services. The frontend calls the API origin configured in `VITE_API_URL`. The API connects to the database selected by `DB_DIALECT` and must have production frontend/backend origins and OAuth callback URLs configured. CORS currently allows the local Vite origin and the known frontend hostname; update `backend/src/app.js` when deployment hostnames change.

## Local setup

1. Install a supported Node.js version, npm, and either MySQL or PostgreSQL.
2. Create a fresh database and run its matching schema: `backend/config/schema.sql` for MySQL or `backend/config/schema.postgres.sql` for PostgreSQL.
3. Copy `backend/.env.example` and `frontend/.env.example` to local `.env` files and fill in values. `DB_DIALECT` defaults to `mysql`; use `postgres` with `DATABASE_URL` for PostgreSQL. In MySQL mode, the backend falls back to `localhost`, port `3306`, and database `financemanager` when connection settings are omitted.
4. Install packages with `npm ci --prefix backend` and `npm ci --prefix frontend` using the checked-in lockfiles.
5. Run the API with `npm run dev --prefix backend`, then the frontend with `npm run dev --prefix frontend`.

The backend uses `PORT` (defaults to 4000) and verifies the selected database connection before serving. The frontend's local API URL is in `frontend/.env.example`.

See [Backend README](../backend/README.md) and [Frontend README](../frontend/README.md) for service-specific setup. Keep secrets in deployment environment settings or ignored `.env` files. Never commit credentials.

## Important environment variables

| Variable | Used by | Purpose |
|---|---|---|
| `PORT` | Backend | HTTP listen port |
| `DB_DIALECT` | Backend | Selects `mysql` (default) or `postgres` |
| `DATABASE_URL` | Backend | PostgreSQL connection string; required in PostgreSQL mode |
| `MYSQLHOST`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE`, `MYSQLPORT` | Backend | MySQL connection |
| `JWT_SECRET` | Backend | Signs/verifies authentication tokens |
| `FRONTEND_URL`, `BACKEND_URL` | Backend | Origin and OAuth URL construction |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Backend | Google OAuth |
| `GOOGLE_CALLBACK_URL`, `GOOGLE_LINK_CALLBACK_URL` | Backend | OAuth callbacks |
| `RESEND_API_KEY` | Backend | Password reset email delivery |
| `VITE_API_URL` | Frontend | API base URL; public in the built app |

Use the checked-in `.env.example` files as the authoritative list. Some values are only necessary for the integration they configure, but current backend initialization may expect more than a minimal local setup. For Neon, use its SSL-enabled connection string and store it only in the backend environment.

## Schema changes and database safety

The two schema files create fresh database structures; `CREATE TABLE IF NOT EXISTS` does not migrate existing columns. For production changes, back up first, prepare a reviewed migration, apply it to the selected database, and deploy compatible code. The project does not currently have an automatic migration runner documented here. PostgreSQL updates `updated_at` in the repository queries rather than through schema triggers.

