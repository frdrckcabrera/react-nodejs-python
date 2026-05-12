# Sales Reporting and Data Processing Platform

Portfolio-grade reporting platform that demonstrates project-based backend experience with Node.js, TypeScript, Python, FastAPI, PostgreSQL, Redis, Docker, and React.

The application models a realistic internal sales operations workflow: authenticated users browse order and outlet data, request asynchronous CSV reports, track report status, and download completed exports.

## Architecture

```text
React + TypeScript web app
        |
Node.js + TypeScript API
Auth, RBAC boundary, REST endpoints, pagination, report job creation
        |
PostgreSQL
Relational sales data, users, report metadata, export metadata
        |
Redis Streams
Report job queue and short-lived job status cache
        |
Python + FastAPI worker
Report aggregation, CSV export generation, job status updates
```

The Node.js API owns the user-facing contract. The Python service is intentionally focused on data processing and export generation.

## Tech Stack

- Frontend: Vite, React, TypeScript
- API: Node.js, NestJS, TypeScript, direct SQL with `pg`
- Worker: Python, FastAPI, asyncpg, Redis client
- Data: PostgreSQL, Redis Streams
- Runtime: Docker Compose

Direct SQL is used in the first pass so schema constraints, indexes, and reporting queries are visible. An ORM can be added later if it reduces maintenance cost.

## Local Setup

Create a local env file. Secrets are intentionally not committed.

```bash
cp .env.example .env
```

Set `POSTGRES_PASSWORD`, `JWT_SECRET`, and `SEED_USER_PASSWORD` in `.env`, then generate the matching seed hash:

```bash
SEED_USER_PASSWORD="<your-local-seed-password>" node scripts/hash-password.mjs
```

PowerShell:

```powershell
$env:SEED_USER_PASSWORD="<your-local-seed-password>"; node scripts/hash-password.mjs
```

Copy the generated `SEED_USER_PASSWORD_HASH=...` line into `.env`. The helper escapes `$` characters for Docker Compose.

Start the full stack:

```bash
docker compose up --build
```

Open the frontend:

```text
http://localhost:5173
```

Seeded credentials:

```text
admin@example.com / value of SEED_USER_PASSWORD in .env
manager@example.com / value of SEED_USER_PASSWORD in .env
analyst@example.com / value of SEED_USER_PASSWORD in .env
```

Service URLs:

- Web: `http://localhost:5173`
- API health: `http://localhost:3000/api/health`
- Worker health: `http://localhost:8000/health`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

## Main Workflows

1. Sign in with a seeded user.
2. Review dashboard sales totals and report job status.
3. Browse paginated orders and outlets with filters.
4. Request a report from the Reports screen.
5. The Node API inserts a report job and writes a Redis Stream event.
6. The Python worker consumes the event, runs PostgreSQL aggregation queries, writes a CSV export, and marks the job completed.
7. Download the completed CSV export from the Reports screen.

## API Examples

Login:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"manager@example.com\",\"password\":\"$SEED_USER_PASSWORD\"}"
```

List orders:

```bash
curl "http://localhost:3000/api/orders?page=1&limit=25&status=fulfilled" \
  -H "Authorization: Bearer <token>"
```

Create report job:

```bash
curl -X POST http://localhost:3000/api/reports/jobs \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"reportType":"sales_summary","startDate":"2026-01-01","endDate":"2026-04-30","regionCode":"NE"}'
```

## Testing

After installing dependencies locally:

```bash
npm test
```

Worker tests:

```bash
cd apps/worker
pip install -e ".[test]"
pytest
```

The first committed tests cover password hash verification in the API and CSV export formatting in the worker. Broader endpoint and workflow tests should be added as the vertical slice matures.

## Database

The default seed creates users, roles, regions, representatives, outlets, products, 240 orders, and order items. The schema includes indexes for order browsing, date-range reporting, report job lookup, and JSONB report parameters.

For larger local performance checks, run:

```bash
psql "$DATABASE_URL" -f infra/db/large-seed.sql
```

## Resume-Ready Summary

Sales Reporting and Data Processing Platform | Node.js, TypeScript, Python, FastAPI, PostgreSQL, Redis, Docker

Built a production-style project with a Node.js API layer and Python worker service for asynchronous report generation. Implemented authentication, role-based report access, pagination, PostgreSQL indexing, Redis-backed job coordination, CSV exports, Dockerized local development, and focused tests.

Use this as project-based experience, not employment experience.
