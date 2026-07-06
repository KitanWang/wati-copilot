# Wati Automation Builder Copilot

A runnable full-stack prototype that turns natural-language intent into a Wati-style chatbot graph, explains and reviews the result, and executes safe mock conversations through each branch.

## What is included

- React 19 + TypeScript + Material UI + React Flow frontend
- Node.js + Express 5 clean service/repository backend
- PostgreSQL + Prisma schema, migration, and idempotent seed
- JWT authentication and owner-scoped data access
- Deterministic flow generation, review, explanation, and simulation
- OpenAPI 3.0, Swagger UI, Postman collection, and Mermaid architecture diagrams
- Vitest unit/integration tests, ESLint, strict TypeScript, Docker Compose, and GitHub Actions

The requirements prioritize a small working loop. The local generator intentionally needs no external AI key: it is reproducible and easy to test, while the service boundary allows a constrained LLM planner to replace it later.

## Quick start with Docker

Prerequisites: Docker Desktop with Compose.

```bash
docker compose up --build
```

Open:

- Web app: <http://localhost:8080>
- Swagger UI: <http://localhost:4000/docs>
- API liveness: <http://localhost:4000/health/live>

The API container applies committed migrations on startup. To load the demo user after startup:

```bash
docker compose exec api pnpm prisma:seed
```

Demo credentials: `demo@wati.io` / `Demo1234!`.

## Local development

Prerequisites: Node.js 22+, pnpm 11+, and PostgreSQL 16+.

```bash
cp .env.example .env
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

On PowerShell, use `Copy-Item .env.example .env` for the first command. The Vite app runs on <http://localhost:5173> and the API on <http://localhost:4000>.

For a zero-database review run, set `STORAGE_DRIVER=memory` before `pnpm dev`. The same demo account is preloaded and data lasts for the API process lifetime; PostgreSQL remains the default and production path.

Useful commands:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:coverage
pnpm build
```

## Try the core flow

1. Sign in with the demo account.
2. Generate the prefilled buyer/seller prompt.
3. Inspect the React Flow graph, explanation, and review tab.
4. Test once with `buyer` and again with `seller`; the interpreter visits different graph paths.
5. Generate the API example to see a non-blocking failure-path warning.
6. Publish a valid flow; the backend revalidates immediately before the state change.

## Repository map

```text
apps/
  api/
    prisma/              schema, migration, seed
    src/domain/          graph and aggregate contracts
    src/repositories/    persistence ports and Prisma adapters
    src/services/        auth, generation, review, explanation, simulation
    src/http/            validation, middleware, versioned routes
    tests/               service and HTTP integration tests
  web/
    src/api/             Axios client and interceptors
    src/components/      shell, auth guard, error/loading states
    src/features/        graph canvas, review, simulator
    src/pages/           auth, dashboard, builder
docs/
  openapi.yaml           OpenAPI 3.0 source of truth
  API.md                 human-readable API guide
  postman_collection.json
  diagrams.md            architecture, DFD, process, sequence, ERD, deployment
  WRITEUP.md             one-page take-home write-up
  DEMO_SCRIPT.md         timed 3-5 minute recording guide
```

## Architecture in one minute

HTTP routes validate with Zod and call application services. `AutomationService` orchestrates four pure-ish graph capabilities: generation, validation, explanation, and simulation. Repository interfaces prevent business logic from depending on Prisma and make integration tests run without a database. PostgreSQL stores relational ownership/lifecycle columns and JSONB graph artifacts. Every repository lookup includes `ownerId` or `userId`.

The simulator is an interpreter, not a set of canned replies. It stores question variables, follows condition handles, and emits a timestamped transcript. A 50-node budget stops accidental cycles. API calls, messages, assignments, and waits never perform external side effects.

See [system diagrams](docs/diagrams.md) and the [take-home write-up](docs/WRITEUP.md) for rationale and V2 trade-offs.

## API behavior

The API lives under `/api/v1`. Successful single-resource responses use `{ "data": ... }`; list responses add `pagination`; failures use `{ "error": { "code", "message", "details?", "requestId?" } }`. General traffic is rate-limited, authentication endpoints have a tighter quota, and logs redact credentials and authorization headers.

Import [docs/postman_collection.json](docs/postman_collection.json) or use Swagger UI. The collection captures JWT and automation ID automatically after Login and Generate.

## Security notes

- Bcrypt cost 12, expiring issuer/audience JWTs, Helmet, allowlisted CORS, request size limits, rate limits, strict input schemas, Prisma parameterization, non-root API container, and redacted structured logs are enabled.
- Secrets and environment files are ignored by Git. Replace all development credentials in deployed environments.
- Local storage is an explicit prototype trade-off. Production should add rotating HttpOnly refresh cookies, CSP tuned to the deployed frontend, Redis-backed quotas, encrypted integration secrets, audit trails, and key rotation.

## Current scope boundaries

This demo does not send WhatsApp messages, call real APIs, wait in real time, or deploy to Wati. It does not yet offer visual node configuration editing or arbitrary LLM planning. These constraints make the required experience reliable and safe inside the take-home timebox.
