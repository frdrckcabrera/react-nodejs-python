# API Notes

Base URL:

```text
http://localhost:3000/api
```

Authenticated routes require:

```text
Authorization: Bearer <token>
```

## Auth

`POST /auth/login`

Request:

```json
{
  "email": "manager@example.com",
  "password": "<value of SEED_USER_PASSWORD from your local .env>"
}
```

Response:

```json
{
  "accessToken": "...",
  "user": {
    "id": "...",
    "email": "manager@example.com",
    "name": "Morgan Manager",
    "role": "manager"
  }
}
```

## Dashboard

`GET /dashboard/summary`

Returns 90-day order count, revenue, average order value, revenue by region, and report status counts.

## Orders

`GET /orders?page=1&limit=25&status=fulfilled&search=Outlet`

Supported query parameters:

- `page`
- `limit`
- `status`
- `search`
- `startDate`
- `endDate`

## Outlets

`GET /outlets?page=1&limit=25&region=NE&search=Outlet`

Supported query parameters:

- `page`
- `limit`
- `search`
- `region`
- `segment`

## Reports

`POST /reports/jobs`

Request:

```json
{
  "reportType": "sales_summary",
  "startDate": "2026-01-01",
  "endDate": "2026-04-30",
  "regionCode": "NE"
}
```

Supported report types:

- `sales_summary`
- `outlet_performance`
- `product_mix`

`GET /reports/jobs`

Managers and admins can see all jobs. Analysts can see only their own jobs.

`GET /reports/jobs/:id`

Returns job details if the authenticated user is authorized to view the job.

`GET /reports/jobs/:id/download`

Downloads a completed CSV export. The route is authenticated so the frontend downloads with an authorization header instead of a plain public link.
