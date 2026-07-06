# 3-5 minute demo script

## 0:00-0:30 - Frame the problem

“The goal is to turn an ambiguous sentence into something inspectable and testable before it touches a customer. I focused on generation, explanation, risk review, and a side-effect-free rehearsal.”

Start with `demo@wati.io` / `Demo1234!`.

## 0:30-1:35 - Prompt one: branching lead route

Use the first example prompt. Generate it, then point out the Wati vocabulary on the canvas: inbound trigger, ask question, condition, assign team, send message, end. Open **Explain**, then **Review**. Mention that the graph, explanation, and validation are one persisted draft.

Open **Test flow**, answer `buyer`, and run. Show the Sales assignment. Run again with `seller` and show the help article path. Emphasize that both are real graph traversals, not canned screenshots.

## 1:35-2:25 - Prompt two: time and handoff

Return home and use: “When someone messages us, wait 2 hours, send a welcome message, then assign the conversation to support.”

Show the Wait, Send Message, and Assign Team nodes. Simulate it and call out that waits are recorded and skipped, so the test is immediate and deterministic.

## 2:25-3:20 - Prompt three: API risk

Use: “When an order changes, call our API, notify the customer, and assign the conversation to operations.”

Open **Review** and show the `API_FAILURE_PATH` warning. Explain that warnings remain visible while structural errors block Publish. Simulate and show that the API call is mocked rather than sent.

## 3:20-4:10 - Backend and quality

Briefly show `docs/diagrams.md`, Swagger at `/docs`, and tests. Explain the service boundaries, repository ownership filters, PostgreSQL JSON graph, 50-node execution budget, stable errors/request IDs, Docker Compose, and CI.

## 4:10-4:40 - Trade-offs

Close with the deterministic generator trade-off and V2 seam: a constrained LLM planner can replace generation without changing the graph validator, simulator, API, or UI. Mention node editing, refresh cookies, Wati deployment, audit events, and retry branches as deliberate next steps.
