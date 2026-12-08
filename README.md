# ServicePulse

ServicePulse is a service-operations dashboard for exploring request volume, errors, latency, and infrastructure cost. It includes a sample dataset covering October 1–30, 2026 and highlights services whose recent error rate or latency has increased.

The application has a Next.js frontend, a NestJS API, and a PostgreSQL database accessed through Prisma. Docker Compose runs all three services together.

## Getting started

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) with Docker Compose, running before you start.
- Ports **3000** and **4000** available on your computer.

From the project root, build and start the application:

```bash
docker compose up --build
```

The first build downloads images and dependencies, so it can take several minutes. When startup completes, open:

- Dashboard: [http://localhost:3000](http://localhost:3000)
- API health check: [http://localhost:4000/api/health](http://localhost:4000/api/health)

The API waits for PostgreSQL, applies the Prisma schema, and seeds the sample data before serving requests. The frontend can be ready before the API finishes starting; allow extra time if it initially reports that the API is unavailable.

> **Database reset on startup:** Every API container start replaces the application's `ServiceUsage` and `QuarantinedRecord` data with the bundled sample dataset. Do not use this startup flow with data you need to preserve.

### Stop and restart

Press `Ctrl+C` to stop an attached Compose session. To start again using existing images:

```bash
docker compose up
```

Use `docker compose up --build` after changing application code or dependencies. `npm start` at the project root also runs Compose with `--build`.

To stop and remove the containers and network:

```bash
docker compose down
```

The PostgreSQL volume remains when using `docker compose down`. Compose builds images automatically if they do not yet exist.

## Using the dashboard

- **Service** selects one exact service name; **Search services** matches a partial name. When both are set, the API applies the exact service filter.
- **Date range** filters data inclusively. The default range matches the bundled October 2026 dataset.
- The summary cards show total requests, weighted error rate, and validated cost for the selected data.
- The trend chart displays daily p95 latency observations and per-record error rates. The performance table groups results by service.
- Alerts compare the latest seven days in the selected data with the preceding seven days and appear when error rate or average daily p95 increases by at least 20%.

## API

The API listens on port `4000` and uses the `/api` prefix.

| Method and endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Returns API health status. |
| `GET /api/services` | Lists available service names. |
| `GET /api/usage` | Returns matching stored usage records. |
| `GET /api/dashboard` | Returns summary metrics, trends, service performance, alerts, and coverage notes. |

The usage and dashboard endpoints accept optional `service`, `search`, `startDate`, and `endDate` query parameters. Dates should use `YYYY-MM-DD`. For example:

```text
http://localhost:4000/api/dashboard?service=payments-api&startDate=2026-10-01&endDate=2026-10-30
```

## Project structure

```text
frontend/
  app/                         Next.js route, layout, providers, and global styles
  features/dashboard/          Dashboard component and response types
  components/                  Shared UI components
  lib/                         Shared API helper
backend/
  src/dashboard/               Dashboard module, controller, service, and query DTO
  src/data/                    Data cleaning logic and tests
  prisma/                      Database schema and seed script
data/service-usage.json        Original sample data
docker-compose.yml             Database, API, and frontend services
```

The frontend uses Ant Design, Tailwind CSS, TanStack Query, and Recharts. The backend uses NestJS, Prisma, and PostgreSQL.

## Local development without application containers

You need Node.js 22, npm, and a PostgreSQL database reachable from your host. The Compose database is not published to the host by default, so use a separately accessible PostgreSQL instance for this workflow.

1. Install dependencies and generate the Prisma client from the project root:

   ```bash
   npm run setup
   ```

2. Set `DATABASE_URL` in the backend process environment. An example is provided in `.env.example`. In PowerShell, set the variable for the current terminal with:

   ```powershell
   $env:DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/servicepulse?schema=public'
   ```

   Create the database if needed, then apply the schema and seed the sample data:

   ```bash
   cd backend
   npx prisma db push
   npm run seed
   npm run start:dev
   ```

   The seed replaces the two application tables, as described above.

3. In a second terminal, start the frontend:

   ```bash
   cd frontend
   npm run dev
   ```

   The frontend defaults to `http://localhost:4000/api`. Set `NEXT_PUBLIC_API_URL` before starting or building the frontend if the API is elsewhere. Next.js embeds public environment variables in the frontend build, so rebuild after changing this value for a production deployment.

The root [`.env.example`](.env.example) documents all supported variables. It is a reference and is not automatically loaded by both applications: set the values in each process environment as needed. Docker Compose supplies its own service configuration and does not require copying that file. `PORT` controls the backend port; if you change it, also update the frontend API URL.

## Tests and builds

After installing dependencies, run these commands from the project root:

```bash
npm test       # backend data-cleaning tests
npm run build  # backend and frontend production builds
```

Generate the Prisma client first with `npm --prefix backend run prisma:generate` if it is missing. The backend build requires the generated client.

## Data quality and metric definitions

The source dataset in `data/service-usage.json` is left unchanged; cleaning happens during seeding. It contains 241 raw records. One exact duplicate is removed and two conflicting records are quarantined, leaving 238 validated records.

| Finding | Handling |
| --- | --- |
| Duplicate October 12 `payments-api` record | Remove the exact duplicate. |
| Missing p95 values | Preserve as null and show N/A where applicable. |
| Negative October 9 `search` cost | Exclude from validated cost without guessing a correction. |
| October 19 `Payments-API` / `payments-api` conflict | Quarantine both conflicting records. |
| Missing October 19 `web-gateway` record | Report the coverage gap; do not invent a record. |
| Unordered source rows | Sort validated records by date and service. |

Weighted error rate is `sum(errors) / sum(requests) × 100`. Validated cost sums recorded non-negative costs. Average daily p95 is the arithmetic average of available daily p95 observations; it is **not** a global p95. The dataset-specific coverage notes are currently hard-coded, and the seed is intended for a demonstration rather than production ingestion or audit history.

## Troubleshooting

- **Docker cannot connect to the engine:** Start Docker Desktop and wait until its engine is running, then retry the Compose command.
- **Port already in use:** Stop the process using port 3000 or 4000, or change the corresponding host port in `docker-compose.yml`.
- **Dashboard says the API is unavailable:** Wait for the database and seed to finish, then check `/api/health` and inspect output with `docker compose logs api`.
- **Changes are missing:** Run `docker compose up --build` to rebuild the application images.
