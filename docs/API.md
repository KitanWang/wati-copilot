# Wati Automation Builder Copilot API

The source of truth is [openapi.yaml](./openapi.yaml). Interactive Swagger UI is available at `http://localhost:4000/docs` while the API is running.

## Conventions

- Base URL: `http://localhost:4000/api/v1`
- Media type: `application/json`; the OpenAPI document is also served as `text/yaml`.
- Authentication: JWT Bearer token, except registration, login, and liveness.
- Versioning: major version in the URL. Additive changes stay in v1; breaking changes get a new path such as `/api/v2`.
- Ownership: automation and simulation access is always scoped to the JWT subject. Cross-tenant IDs return 404.
- Dates: ISO 8601 UTC strings.
- IDs: UUIDs.
- Mutations: graph changes increment `version` and return the automation to `DRAFT`.

## Endpoint summary

| Method | Path | Authentication | Business behavior |
| --- | --- | --- | --- |
| GET | `/health/live` | None | Process liveness; mounted at the host root. |
| POST | `/auth/register` | None | Create an account, hash the password, issue JWT. |
| POST | `/auth/login` | None | Verify credentials and issue JWT. |
| GET | `/auth/me` | Bearer | Restore the current user. |
| POST | `/automations/generate` | Bearer | Generate, validate, explain, and persist a Wati-style draft. |
| GET | `/automations` | Bearer | Search/filter a paginated owned list. |
| GET | `/automations/{id}` | Bearer | Load complete graph and derived analysis. |
| PATCH | `/automations/{id}` | Bearer | Partially update name, intent, or graph. |
| PUT | `/automations/{id}/flow` | Bearer | Replace the complete graph resource. |
| DELETE | `/automations/{id}` | Bearer | Delete flow and cascade its simulations. |
| POST | `/automations/{id}/validate` | Bearer | Re-run structural and safety review. |
| GET | `/automations/{id}/explanation` | Bearer | Read the current plain-language explanation. |
| POST | `/automations/{id}/publish` | Bearer | Publish only when no blocking error exists. |
| POST | `/automations/{id}/simulations` | Bearer | Run and record a side-effect-free conversation. |
| GET | `/automations/{id}/simulations` | Bearer | Read paginated simulation history. |

## Authentication

Register or log in, then send the returned token:

```http
Authorization: Bearer <jwt>
```

Tokens include subject, email, role, issuer, audience, and expiry. Passwords are bcrypt-hashed with cost 12. The frontend stores the token in persisted browser state for prototype convenience; production V2 should use short-lived access tokens plus rotating HttpOnly refresh cookies.

## Flow contract

Every flow uses `schemaVersion: "1.0"`, `nodes`, `edges`, and generation metadata. Supported node types are:

- `TRIGGER`: entry event such as `INBOUND_MESSAGE` or `ORDER_UPDATED`.
- `SEND_MESSAGE`: sends configured text during a real execution; simulation only records it.
- `ASK_QUESTION`: emits a prompt and stores the contact answer in `config.variable`.
- `CONDITION`: evaluates a variable and selects an edge by `sourceHandle`.
- `API_CALL`: contains method, HTTPS URL, and timeout; simulation uses supplied mocks.
- `ASSIGN_TEAM`: records a handoff to Sales, Support, Operations, or another team.
- `WAIT`: delays a real flow; simulation records and skips the wait.
- `END`: explicit successful termination.

The current generator is intentionally deterministic and local: it makes the prototype reproducible, requires no vendor key, and is easy to regression-test. Its service boundary can later host a model-backed planner that must return the same validated graph contract.

## Generation example

```bash
curl -X POST http://localhost:4000/api/v1/automations/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"intent":"When a new contact messages us, ask if they are a buyer or seller, route buyers to sales and send sellers our help article."}'
```

The operation creates one draft containing the graph, explanation, and validation snapshot. Buyer/seller language creates two condition branches; other intents assemble inferred wait, API call, message, and team-assignment steps in intent order.

## Validation and publishing

Validation reports issues rather than failing the request. Checks include duplicate IDs, exactly one trigger, dangling edges, unreachable nodes, dead ends, incomplete condition branches, missing variables, invalid waits, insecure HTTP URLs, and absent API failure handling.

`valid` means there are no `ERROR` issues. `WARNING` issues are visible but non-blocking in this MVP. Publishing re-runs validation to avoid a stale-check race and responds with `422 FLOW_INVALID` when errors remain.

## Simulation

Simulation accepts the contact's initial message, a string map keyed by question variable, and optional URL-keyed mock API responses. The interpreter:

1. Starts at the sole trigger.
2. Records messages and answers in a timestamped transcript.
3. Evaluates `EQUALS` and `CONTAINS` condition rules.
4. Mocks API calls and skips wall-clock waits.
5. Stops at `END`, a dead end, or a 50-node safety budget.

No WhatsApp messages, assignments, delays, or HTTP calls leave the process.

## Pagination

List endpoints accept `page` (default 1) and `pageSize` (default 20, maximum 100). Responses have a stable envelope:

```json
{
  "data": [],
  "pagination": { "page": 1, "pageSize": 20, "total": 0, "totalPages": 0 }
}
```

Automations additionally accept `search` and `status=DRAFT|PUBLISHED|ARCHIVED`.

## Errors

All application errors use one envelope. The request ID also appears in the `X-Request-Id` response header and structured logs.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [{ "path": ["intent"], "message": "Too small" }],
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

| HTTP | Stable codes | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Malformed or out-of-range input. |
| 401 | `AUTH_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` | Authentication failed. |
| 404 | `NOT_FOUND`, `ROUTE_NOT_FOUND` | Missing or not-owned resource. |
| 409 | `EMAIL_IN_USE`, `CONFLICT` | Unique data conflict. |
| 422 | `FLOW_INVALID` | Publish blocked by graph errors. |
| 429 | `RATE_LIMITED` | Quota exceeded; honor `Retry-After`. |
| 500 | `INTERNAL_ERROR` | Unexpected server failure; use request ID for diagnosis. |

## Rate limits

- General: 120 requests per 60 seconds per client.
- Login/registration: 20 requests per 15 minutes per client.
- Configuration: `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX`.
- Headers: standards-based `RateLimit`, `RateLimit-Policy`, and `Retry-After`.

At multi-instance scale, move counters from process memory to Redis and key authenticated requests by tenant/user in addition to trusted proxy IP.
