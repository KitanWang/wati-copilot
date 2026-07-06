# Automation Builder Copilot - take-home write-up

## Problem and MVP scope

The hardest part is not drawing nodes; it is turning ambiguous intent into an artifact that a user can inspect and trust before it affects a customer. This MVP therefore closes one narrow loop well: describe an automation, receive a Wati-style node graph, understand and review it, then rehearse both branches in a side-effect-free conversation. Authentication, persistence, versioning, and publish gating make the loop feel real without pretending to be a production WhatsApp executor.

## Architecture and key decisions

The monorepo contains a React/TypeScript SPA and a Node/Express API. The backend uses small application services for generation, validation, explanation, and simulation; repository interfaces isolate Prisma/PostgreSQL. A graph is stored as versioned JSON because node configurations are heterogeneous and evolve faster than the relational ownership/lifecycle data around them. Simulation is a deterministic graph interpreter with a 50-step budget. API calls, waits, messages, and assignments are recorded rather than executed.

The copilot is deliberately local and deterministic. That keeps the demo runnable with no vendor key, produces repeatable tests, and makes failure behavior legible. The `FlowGenerator` boundary is the seam for a future model-backed planner: any provider must emit the same schema and pass the same validator before persistence.

## How AI and agents were used

Codex was directed to analyze the PDF visually and textually, turn the evaluation rubric into an implementation order, design the API/domain model, scaffold both applications, author tests and diagrams, run static/runtime checks, and iterate on discovered defects. Agentic value also appears in the product: the local copilot generates the graph, explains it, reviews risky paths, and provides actionable suggestions.

## Manual review

I manually prioritized the four required loops, checked that buyer and seller inputs traverse different branches, kept simulations free of external side effects, reviewed tenant ownership at every data-access method, and made publish revalidate instead of trusting stale state. I also reviewed the visual graph, error/loading states, responsive layout, Swagger contract, structured logs, secret handling, and migration/seed path.

## Trade-offs and V2

This time-boxed MVP does not execute real Wati workflows, edit node configuration visually, implement refresh-token rotation, or resolve arbitrary language with an LLM. V2 would add a provider-agnostic model planner with constrained structured output, schema migrations for flow versions, an interactive node inspector, undo/redo and optimistic concurrency, explicit API retry/fallback branches, generated path test cases, Redis rate limits, OpenTelemetry traces, encrypted integration secrets, audit events, and a Wati deployment adapter with approval and rollback.
