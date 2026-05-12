\# AGENTS.md



\## Project Overview



This project is a portfolio-grade, production-style \*\*Sales Reporting \& Data Processing Platform\*\* built to demonstrate backend depth with \*\*Node.js\*\*, \*\*TypeScript\*\*, \*\*Python\*\*, \*\*FastAPI\*\*, \*\*PostgreSQL\*\*, \*\*Redis\*\*, and \*\*Docker\*\*, with a frontend built in \*\*React.js\*\* and \*\*TypeScript\*\*.



The project should feel like a real internal reporting platform for sales, outlets, orders, representatives, and asynchronous report generation. It should highlight practical full-stack engineering: API design, background jobs, database modeling, pagination, exports, testing, observability, and clean deployment setup.



\## Primary Goal



Build a credible personal project that can be included on a resume as project-based experience with Node.js and Python.



The implementation should prove that the developer can:



\- Design and implement a Node.js backend API using TypeScript.

\- Build a Python/FastAPI service for data processing and report generation.

\- Model relational reporting data in PostgreSQL.

\- Use Redis for queues, job state, caching, or rate limiting where appropriate.

\- Build a React/TypeScript frontend for operational reporting workflows.

\- Use Docker to run the full system consistently.

\- Write meaningful tests and documentation.

\- Explain architectural tradeoffs clearly in the README.



\## Architecture



Preferred architecture:



```text

React + TypeScript frontend

&#x20;       |

Node.js + TypeScript API service

Auth, RBAC, GraphQL/REST, pagination, validation

&#x20;       |

PostgreSQL

Core relational data and report metadata

&#x20;       |

Redis

Queue, cache, job status, rate limiting

&#x20;       |

Python + FastAPI worker/service

Async report generation, aggregation, CSV export

```



The Node.js service should own the user-facing API. The Python service should handle compute-heavy or data-processing workflows, especially report generation and export jobs.



\## Intended Repository Structure



Use this structure unless there is a strong reason to change it:



```text

.

├── apps/

│   ├── web/                 # React + TypeScript frontend

│   ├── api/                 # Node.js + TypeScript API service

│   └── worker/              # Python + FastAPI report worker/service

├── packages/

│   └── shared/              # Optional shared contracts, schemas, types

├── infra/

│   ├── docker/              # Docker-related support files

│   └── db/                  # SQL init, migrations, seed references

├── docs/

│   ├── architecture.md

│   ├── api.md

│   └── resume-notes.md

├── docker-compose.yml

├── README.md

└── AGENTS.md

```



Keep the structure simple. Do not introduce a monorepo tool unless it clearly improves local development.



\## Product Scope



Core domain entities should include:



\- Users

\- Roles and permissions

\- Sales representatives

\- Outlets/customers

\- Products

\- Orders

\- Order items

\- Sales regions or territories

\- Report jobs

\- Export files or export metadata



Core user workflows should include:



\- Login and authenticated access.

\- Dashboard summary of sales activity.

\- Outlet/order browsing with filters and pagination.

\- Report request creation.

\- Report job status tracking.

\- CSV export download when a report is complete.

\- Admin or manager-only report access where relevant.



Avoid building a generic todo app, ecommerce demo, or purely tutorial-style project. The project should connect to real business reporting and data operations.



\## Frontend Standards



Use \*\*React.js\*\* with \*\*TypeScript\*\*.



Frontend expectations:



\- Prefer functional components and hooks.

\- Use a predictable folder structure by feature or route.

\- Keep API calls isolated in service/client modules.

\- Use typed request and response models.

\- Handle loading, empty, error, and success states explicitly.

\- Build dense, practical operational screens rather than marketing-style pages.

\- Use tables, filters, segmented controls, date ranges, export buttons, status badges, and detail panels where appropriate.

\- Keep UI copy concise and professional.

\- Validate forms before submission.

\- Avoid decorative UI that does not support the reporting workflow.



Suggested frontend screens:



\- Login

\- Dashboard

\- Orders list

\- Outlets list

\- Report builder

\- Report job history

\- Report job detail



\## Node.js API Standards



Use \*\*Node.js\*\* with \*\*TypeScript\*\*.



Preferred options:



\- NestJS if the project needs a structured, enterprise-style API.

\- Fastify or Express if keeping the API lightweight.

\- GraphQL is acceptable if the schema is designed carefully and N+1 issues are addressed.

\- REST is acceptable if it better supports simple report/export workflows.



The API service should demonstrate:



\- Authentication and authorization.

\- Role-based access control.

\- Input validation.

\- Error handling with consistent response shapes.

\- Pagination, filtering, and sorting.

\- Report job creation and status lookup.

\- Database access through a clear data access layer.

\- Redis usage for queues, cache, rate limiting, or job status.

\- Tests for business logic and API endpoints.



If GraphQL is used:



\- Define clear schema types for users, outlets, orders, reports, and report jobs.

\- Use cursor pagination for large lists.

\- Avoid unbounded nested queries.

\- Use DataLoader or equivalent batching where relationships can cause N+1 queries.

\- Add query complexity/depth protections if supported by the chosen framework.



\## Python Worker Standards



Use \*\*Python\*\* with \*\*FastAPI\*\* for the worker/reporting service.



The Python service should demonstrate:



\- Report generation from PostgreSQL data.

\- CSV export creation.

\- Job status updates.

\- Clear request/response schemas with Pydantic.

\- Background processing or queue consumption.

\- Structured logging.

\- Tests for report generation logic.

\- Separation between API routes, services, repositories, and export utilities.



Python should not duplicate the main Node.js API. Its purpose is specialized processing, aggregation, and export generation.



\## Database Standards



Use \*\*PostgreSQL\*\* as the primary database.



Database expectations:



\- Use migrations.

\- Use realistic relational constraints.

\- Add indexes for filtering, joins, date ranges, and report queries.

\- Seed enough data to demonstrate pagination and report generation.

\- Include at least one intentionally large dataset path for performance demonstration.

\- Document important query and indexing decisions.



Do not rely only on ORM defaults. The project should show that database design was considered intentionally.



\## Redis Standards



Use \*\*Redis\*\* where it adds real value.



Good use cases:



\- Report job queue.

\- Job status cache.

\- Rate limiting.

\- Short-lived dashboard cache.



Avoid adding Redis only as a checkbox. It should support a visible workflow in the app.



\## Docker And Local Development



The full project should run locally with Docker Compose.



Docker setup should include:



\- Frontend app.

\- Node.js API service.

\- Python worker/service.

\- PostgreSQL.

\- Redis.



Local setup should be documented in the README with minimal commands.



The target developer experience:



```text

docker compose up --build

```



After startup, the user should be able to open the frontend, sign in with seeded credentials, request a report, and download an export.



\## Testing Standards



Add tests where they prove important behavior.



Expected coverage:



\- Node.js API unit tests for services/use cases.

\- Node.js API integration tests for critical endpoints or GraphQL operations.

\- Python tests for report generation and export formatting.

\- Frontend component or workflow tests for core screens if practical.

\- Database seed or migration checks where useful.



Prefer focused tests over broad fragile tests.



\## Security Standards



At minimum:



\- Hash passwords securely.

\- Do not commit secrets.

\- Use environment variables for configuration.

\- Validate all external input.

\- Enforce authorization at the API layer.

\- Avoid exposing raw internal errors to clients.

\- Protect report downloads from unauthorized access.



\## Documentation Standards



The README should explain:



\- What the project demonstrates.

\- Architecture diagram.

\- Tech stack.

\- Local setup.

\- Seeded login credentials.

\- Main workflows.

\- API examples.

\- Testing commands.

\- Resume-ready project summary.



The docs folder should include:



\- `docs/architecture.md`: service responsibilities and data flow.

\- `docs/api.md`: API or GraphQL operation examples.

\- `docs/resume-notes.md`: concise resume bullets and interview talking points.



\## Resume Positioning



This project should be described as \*\*project-based backend experience\*\*, not production employment experience.



Suggested resume wording:



```text

Sales Reporting \& Data Processing Platform | Node.js, TypeScript, Python, FastAPI, PostgreSQL, Redis, Docker

Built a production-style backend system with a Node.js API layer and Python worker service for asynchronous report generation. Implemented authentication, role-based access, pagination, PostgreSQL indexing, background jobs, CSV exports, tests, and Dockerized local development.

```



Technology stack wording:



```text

Backend: PHP/Laravel (production), Node.js and Python/FastAPI (project-based)

```



Keep the wording honest. The strength of the project should come from code quality, architecture, documentation, and working functionality.



\## Implementation Priorities



Build in this order:



1\. Repository scaffold and Docker Compose.

2\. PostgreSQL schema, migrations, and seed data.

3\. Node.js API authentication and base domain endpoints.

4\. Report job creation and job status model.

5\. Python report worker/service.

6\. Redis-backed queue or job coordination.

7\. React frontend for dashboard, lists, report requests, and job status.

8\. CSV export download workflow.

9\. Tests and documentation.

10\. Deployment notes or demo recording.



Do not overbuild early. A smaller complete vertical slice is better than many unfinished modules.



\## Definition Of Done



The project is resume-ready when:



\- A new developer can run it from the README.

\- The frontend works against real local services.

\- Seeded data demonstrates meaningful reporting.

\- A report can be requested, processed, tracked, and exported.

\- The Node.js and Python services have clear responsibilities.

\- Tests cover critical backend behavior.

\- Docker Compose runs the main stack.

\- The README explains why Node.js and Python were chosen.

\- The resume bullet is backed by working code.



\## Agent Working Rules



When modifying this project:



\- Read the existing code before proposing architecture changes.

\- Keep changes aligned with the resume goal and production-style backend focus.

\- Prefer boring, maintainable patterns over novelty.

\- Do not add technologies unless they support the core goal.

\- Keep frontend design practical and data-focused.

\- Keep backend boundaries clear between Node.js and Python.

\- Add tests for important behavior introduced by a change.

\- Update documentation when architecture, setup, or workflows change.

\- Avoid claiming production experience in generated resume text.



\## Open Decisions



These decisions can be finalized before or during implementation:



\- Node.js framework: NestJS, Fastify, or Express.

\- API style: GraphQL, REST, or both.

\- Queue implementation: BullMQ, Redis Streams, RQ, Celery, or a simple Redis-backed approach.

\- ORM/query layer: Prisma, Drizzle, TypeORM, SQLAlchemy, or direct SQL where appropriate.

\- Frontend framework setup: Vite React or Next.js.

\- Export storage: local filesystem, database metadata only, or object-storage-compatible abstraction.



Default recommendation:



\- Frontend: Vite + React + TypeScript.

\- API: NestJS + TypeScript.

\- Python service: FastAPI + Pydantic.

\- Database: PostgreSQL.

\- Queue/cache: Redis with BullMQ from Node.js, consumed or coordinated with the Python service through a clear contract.

\- ORM: Prisma for Node.js API; SQLAlchemy or direct SQL for Python reporting queries.





