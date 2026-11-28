# Finance Manager backend

The backend is a Node.js/Express API with selectable MySQL and PostgreSQL database connections. The repository-wide setup is in the [root README](../README.md); API and database details are in [`docs/`](../docs/README.md).

## Local development

From the repository root:

```bash
npm ci --prefix backend
npm run dev --prefix backend
```

The API listens on `PORT` or defaults to `4000`. It verifies the selected database connection before serving requests. The backend does not migrate or create tables at startup.

## Select a database

Set `DB_DIALECT` in `backend/.env`:

- `DB_DIALECT=mysql` selects MySQL. It is the default and uses `MYSQLHOST`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE`, and `MYSQLPORT`.
- `DB_DIALECT=postgres` selects PostgreSQL and requires `DATABASE_URL`. Use the connection string from your PostgreSQL provider. For Neon, copy its connection string with SSL enabled (`sslmode=require`).

The checked-in MySQL schema is `config/schema.sql`; PostgreSQL uses `config/schema.postgres.sql`. Run the matching schema against a fresh database before starting the backend. The connection string is secret: keep it in `.env` or the hosting provider's environment settings, never in source control or frontend variables.

Google OAuth settings, `JWT_SECRET`, and `RESEND_API_KEY` configure the account integrations. See `.env.example` for the full variable list.

## Useful entry points

- `src/app.js` — Express app, middleware, CORS, and route mounting.
- `src/routes/` — HTTP route definitions.
- `src/controllers/` — request/response handling.
- `src/services/` — feature calculations and business logic.
- `src/repositories/` — data access; database-specific syntax is adapted in `config/db.js`.
- `config/schema.sql` — MySQL schema.
- `config/schema.postgres.sql` — PostgreSQL schema.

The root `GET /` endpoint checks API/database availability. Feature routes and authentication requirements are listed in [API reference](../docs/APIReference.md).
