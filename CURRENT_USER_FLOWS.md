# CURRENT_USER_FLOWS.md — Pre-Overhaul User Flows

> Baseline captured before the UI/UX overhaul (25 December 2026).
> These diagrams describe the workflows the codebase implemented at the start of this task, including the points where roles were forced to leave context. The improved target flows are in `PROPOSED_USER_FLOWS.md`.

Legend: `[page]` route in `/app/*`; `(API)` server call; `⚠` friction/disconnect; `✕` blocked step.

## 1. Buyer flow (baseline)

```mermaid
flowchart TD
  A[/app/buyer dashboard/] --> B[/app/buyer/requests/]
  A --> C[/app/buyer/requests/create/]
  A --> D[/app/buyer/partners/]
  A --> E[/app/buyer/bookings/]
  B --> F[/app/buyer/requests/:id/]
  C -->|POST /buyer/requests| F
  C -->|assignments only| G[(request_service_assignments)]
  ⚠1[No service_request created] --> G
  F --> H[Penawaran supplier at bottom of long page]
  F --> I[Service Provider terpilih]
  I --> J[/app/buyer/partners/:id/]
  J -->|Buyer must create service request separately| K[(service_requests)]
  K --> L[Provider can finally quote]
  L --> M[/app/buyer/requests/:id/ quotations]
  M -->|accept quotation| N[/app/buyer/bookings/:id/]
  F --> O[/app/buyer/pools/:poolId/]
  O --> P[/app/buyer/proof/:poolId/]
  F --> Q[/app/buyer/chats/:id/]
```

Buyer pain points:
- Buyer selected a provider during RFQ creation, but the provider received only an assignment. The buyer had to visit a separate partner/service module to create a `service_request` before quotation was possible.
- The RFQ detail stacked unrelated sections; supplier offers (the main decision) sat at the bottom.
- The dashboard showed global demo totals and four buttons, not pending applications or quotations.
- No cross-links from booking detail back to the RFQ hub; chat was created from a buried section.

## 2. Supplier / farmer flow (baseline)

```mermaid
flowchart TD
  S1[/app/supplier dashboard: two links only/] --> S2[/app/supplier/requests/ filter RFQ/]
  S2 --> S3[/app/supplier/requests/:id/ detail + offer form]
  S3 -->|POST /pools/:id/offers| S4[/app/supplier/contributions/]
  S4 --> S5[/app/supplier/contributions/:id/]
  S5 -.-> ⚠1[No link back to originating RFQ]
  S4 -->|accepted offer| S6[Konfirmasi komitmen button]
  S6 --> S7[/app/supplier/batches/]
  S7 --> S8[/app/supplier/batches/:id/]
  S1 --> S9[/app/supplier/chats/]
```

Supplier pain points:
- Dashboard offered no KPI or attention: suppliers had to open every list to discover accepted offers needing commitment.
- `GET /offers/my` returned no `requestId`; contribution detail could not link to the original RFQ.
- Application status, batch/QC state, and chat were in separate modules without shared context.

## 3. Service provider flow (baseline)

```mermaid
flowchart TD
  P1[/app/provider dashboard/] --> P2[/app/provider/assignments/]
  P2 --> P3[/app/provider/assignments/:id/]
  P3 --> ⚠1[Service request terkait: often empty]
  P1 --> P4[/app/provider/requests/]
  P4 --> P5[/app/provider/requests/:id/]
  P5 -->|POST quotation| P6[Buyer accepts quotation]
  P6 --> P7[/app/provider/bookings/:id/]
  P7 --> P8[Update status + submit report]
  P1 --> P9[/app/provider/bookings/]
  P1 --> P10[/app/provider/history/]
```

Provider pain points:
- Receiving an assignment did not produce an actionable service request; quoting was impossible until the buyer took extra steps.
- Assignments, service requests, and bookings were three silos with no primary “next action”.
- There was no accept/reject decision on assignments; only quotation submission was available after manual setup.
- Providers were excluded from Group Chat despite the schema supporting `service_provider` members.
- Booking detail had no return path to the service request.

## 4. Admin flow (baseline)

```mermaid
flowchart LR
  A1[/app/admin/] --> A2[Summary count cards only]
  A2 -.-> ⚠1[No recent RFQ / booking monitoring]
  A2 -.-> ⚠2[No user or company list]
  A2 -.-> ⚠3[No operational attention indicators]
```

Admin pain points:
- Single page of aggregate demo counts; no way to inspect requests, bookings, users, verification states, or pending operational work.
- Any deeper check required direct database access.

## 5. Shared friction across roles

1. **Disconnected records**: related rows (RFQ ↔ service request ↔ booking ↔ chat) existed in the database, but the UI did not consistently surface the relationships.
2. **Flat navigation**: all pages sat at one sidebar level; users had no role-oriented grouping or primary action.
3. **No attention model**: status labels existed, but nothing told a user which records were waiting for their decision.
4. **Duplicated data entry**: provider selection was captured twice (RFQ form and service request form) without linking them.
5. **No URL state**: tabs/filters were local component state, so refresh/back/shared links lost context.
6. **Inconsistent surface**: forms were hand-built with raw controls, mixed English/Indonesian labels, and ad-hoc spacing; dashboards had no shared header/KPI pattern.
