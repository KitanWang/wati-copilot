# System diagrams

All diagrams use Mermaid syntax and render in GitHub, Mermaid Live, or compatible documentation tools.

## System architecture

```mermaid
flowchart LR
    User["Automation designer"] --> Web["React + TypeScript SPA"]
    Web -->|"HTTPS /api/v1 + JWT"| API["Express API"]
    API --> Auth["Auth service"]
    API --> Automation["Automation service"]
    Automation --> Generator["Local copilot generator"]
    Automation --> Validator["Graph validator"]
    Automation --> Explainer["Plain-English explainer"]
    Automation --> Simulator["Deterministic simulator"]
    Auth --> Repo["Repository interfaces"]
    Automation --> Repo
    Repo --> Prisma["Prisma ORM"]
    Prisma --> PostgreSQL[("PostgreSQL")]
    API --> Observability["Pino JSON logs + request IDs"]
```

## Level-one data flow

```mermaid
flowchart TB
    Designer["Designer"] -->|"natural-language intent"| Generate["1. Generate flow"]
    Generate -->|"nodes + edges"| Review["2. Validate and explain"]
    Review -->|"draft + issues"| Store[("Automation store")]
    Store -->|"owned automation"| Canvas["3. Visualize graph"]
    Designer -->|"mock message + answers"| Simulate["4. Simulate"]
    Store -->|"flow snapshot"| Simulate
    Simulate -->|"transcript + visited nodes"| Runs[("Simulation store")]
    Runs -->|"safe result"| Designer
    Designer -->|"publish request"| Gate["5. Validation gate"]
    Store --> Gate
    Gate -->|"valid: publish / invalid: 422"| Store
```

## Intent-to-flow process

```mermaid
flowchart TD
    Start(["Intent received"]) --> Sanitize["Zod length and shape validation"]
    Sanitize --> Trigger["Infer inbound or order trigger"]
    Trigger --> Special{"Buyer and seller intent?"}
    Special -->|"Yes"| Branch["Create question, condition, Sales and article branches"]
    Special -->|"No"| Detect["Detect ask, wait, API, message, and assignment actions"]
    Branch --> Graph["Create UUID nodes, edges, and positions"]
    Detect --> Graph
    Graph --> Validate["Run graph and safety checks"]
    Validate --> Explain["Derive numbered explanation"]
    Explain --> Persist["Persist one DRAFT aggregate"]
    Persist --> Return(["Return graph + review + explanation"])
```

## Validation and publish process

```mermaid
flowchart TD
    Publish(["Publish requested"]) --> Own{"Owned automation exists?"}
    Own -->|"No"| Missing["404 without ownership disclosure"]
    Own -->|"Yes"| Validate["Re-run current graph validation"]
    Validate --> Errors{"Any ERROR issues?"}
    Errors -->|"Yes"| Reject["422 FLOW_INVALID with report"]
    Errors -->|"No"| Update["Set PUBLISHED and increment version"]
    Update --> Done(["Return published automation"])
```

## Mock conversation process

```mermaid
flowchart TD
    Begin(["Load owned flow"]) --> Trigger["Find TRIGGER"]
    Trigger --> Budget{"Under 50 steps?"}
    Budget -->|"No"| Cycle["Fail safely: possible cycle"]
    Budget -->|"Yes"| Kind{"Node type"}
    Kind -->|"Message"| Emit["Append SYSTEM transcript entry"]
    Kind -->|"Question"| Answer["Read supplied answer and store variable"]
    Kind -->|"Condition"| Evaluate["Evaluate rule and select sourceHandle"]
    Kind -->|"API"| Mock["Use supplied/default mock; no network"]
    Kind -->|"Wait"| Skip["Record skipped duration"]
    Kind -->|"Assign"| Assign["Record team handoff; no side effect"]
    Kind -->|"End"| Complete["Persist COMPLETED run"]
    Emit --> Next["Follow edge"]
    Answer --> Next
    Evaluate --> Next
    Mock --> Next
    Skip --> Next
    Assign --> Next
    Next --> Exists{"Target exists?"}
    Exists -->|"Yes"| Budget
    Exists -->|"No"| Dead["Persist FAILED dead-end run"]
```

## Generation sequence

```mermaid
sequenceDiagram
    autonumber
    actor U as Designer
    participant W as React SPA
    participant A as Express API
    participant S as AutomationService
    participant G as FlowGenerator
    participant V as FlowValidator
    participant E as FlowExplainer
    participant P as PostgreSQL
    U->>W: Describe automation
    W->>A: POST /automations/generate
    A->>A: Authenticate + validate request
    A->>S: generate(userId, intent)
    S->>G: generate(intent)
    G-->>S: Flow graph
    S->>V: validate(flow)
    V-->>S: Issues and valid flag
    S->>E: explain(flow)
    E-->>S: Numbered explanation
    S->>P: Insert aggregate JSON
    P-->>S: Stored draft
    S-->>A: Automation
    A-->>W: 201 data envelope
    W-->>U: Canvas + review + explanation
```

## Simulation sequence

```mermaid
sequenceDiagram
    autonumber
    actor U as Designer
    participant W as React SPA
    participant A as Express API
    participant S as AutomationService
    participant R as AutomationRepository
    participant X as FlowSimulator
    participant D as SimulationRepository
    U->>W: Enter mock answers
    W->>A: POST /automations/{id}/simulations
    A->>S: simulate(userId, id, input)
    S->>R: findOwnedById(id, userId)
    R-->>S: Flow
    S->>X: run(flow, input)
    loop Maximum 50 nodes
        X->>X: Execute node with mocked side effects
    end
    X-->>S: Transcript + visited nodes + status
    S->>D: Persist simulation result
    D-->>S: Simulation
    S-->>W: 201 Simulation
    W-->>U: Conversation transcript
```

## Entity relationship diagram

```mermaid
erDiagram
    USER ||--o{ AUTOMATION : owns
    USER ||--o{ SIMULATION : runs
    AUTOMATION ||--o{ SIMULATION : records
    USER {
        uuid id PK
        varchar name
        varchar email UK
        text passwordHash
        enum role
        datetime createdAt
        datetime updatedAt
    }
    AUTOMATION {
        uuid id PK
        uuid ownerId FK
        varchar name
        varchar intent
        enum status
        int version
        jsonb flow
        text explanation
        jsonb validation
        datetime createdAt
        datetime updatedAt
    }
    SIMULATION {
        uuid id PK
        uuid automationId FK
        uuid userId FK
        enum status
        jsonb input
        jsonb transcript
        jsonb visitedNodes
        text error
        datetime createdAt
    }
```

## Deployment architecture

```mermaid
flowchart TB
    Browser["Browser"] -->|"HTTP :8080"| Nginx["Nginx static web container"]
    Browser -->|"HTTP :4000 /api/v1"| API["Node 22 API container - non-root"]
    Nginx --> Assets["Versioned Vite assets"]
    API -->|"Prisma / TCP 5432"| DB[("PostgreSQL 16 container")]
    DB --> Volume[("Persistent Docker volume")]
    API --> Stdout["Structured stdout logs"]
    GitHub["GitHub Actions"] -->|"lint, typecheck, test, build"| Images["Verified build inputs"]
```
