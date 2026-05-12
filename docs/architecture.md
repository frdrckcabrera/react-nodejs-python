# Architecture

## Service Responsibilities

The React app provides operational reporting screens: login, dashboard summary, orders, outlets, report creation, job history, and export download.

The Node.js API is the user-facing backend. It handles authentication, request validation, authorization boundaries, paginated reads, report job creation, report job status lookup, and protected export downloads.

The Python worker owns data-processing workflows. It consumes Redis Stream messages, runs aggregation queries against PostgreSQL, writes CSV files, and updates report/export metadata.

PostgreSQL stores core relational data and report metadata. Redis is used for a real workflow: report queue coordination and short-lived job status cache entries.

## Data Flow

```text
User requests report in React
        |
POST /api/reports/jobs
        |
Node API inserts report_jobs row with status queued
        |
Node API writes report-jobs Redis Stream event
        |
Python worker consumes event
        |
Worker marks job processing and runs aggregation query
        |
Worker writes CSV to shared export volume
        |
Worker marks job completed and inserts export_files metadata
        |
User downloads CSV through authenticated Node API route
```

## Boundary Decisions

- Node.js owns the public API because it demonstrates TypeScript backend design, auth, RBAC, validation, and REST endpoint composition.
- Python is used where it adds a clear specialized role: report processing, aggregation, and export creation.
- Redis Streams are used instead of a Node-only queue abstraction so the queue contract is language-neutral and easy for Python to consume.
- Direct SQL is used initially to make relational modeling, indexes, and report queries explicit.

## Current Limitations

- JWT signing is implemented with Node crypto for a small local project. A production deployment would use managed secrets, key rotation, and more complete token lifecycle handling.
- Export storage is local filesystem through a Docker volume. An object-storage abstraction can be added later without changing the job lifecycle.
- Endpoint integration tests and browser workflow tests are still future work.

