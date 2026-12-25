# PROPOSED_USER_FLOWS.md — Consolidated PanenBridge Workflows

> Updated: 25 December 2026
> Status: implemented and verified. This is the target workflow now live in the application.

## 1. Buyer flow (implemented)

```mermaid
flowchart TD
  A[/app/buyer dashboard<br/>attention + KPIs/] --> B[/app/buyer/requests/create<br/>RFQ + provider selection/]
  B -->|one transaction| C[(buyer_requests + panen_pool)]
  B -->|one per assignment| D[(service_requests status=requested)]
  B -->|provider assignment| E[(assignments status=assigned)]
  D --> F[Provider work queue]
  E --> F
  F -->|accept assignment / quote| G[Quotation submitted]
  A --> H[/app/buyer/requests/:id<br/>transaction hub/]
  H --> I[Tab Ringkasan<br/>details + progress + providers]
  H --> J[Tab Penawaran supplier<br/>review offers]
  H --> K[Tab Layanan<br/>assignment → request → quotation → booking]
  H --> L[Tab Komunikasi<br/>Group Chat members incl. provider]
  J -->|accept offer| M[Supplier commits]
  K -->|accept quotation| N[(booking created)]
  N --> O[/app/buyer/bookings/:id/]
  O --> H
  H --> P[/app/buyer/pools/:id/] --> Q[/app/buyer/proof/:id/]
  M --> R[PanenPool commitment → receipts/QC]
```

Key guarantees:
- Buyer enters provider requirements **once**, inside the RFQ.
- Every selected provider receives a linked service request immediately; no second request to create.
- The RFQ detail is the single transaction hub for offers, services, quotations, bookings, and chat.
- Default tab is attention-driven; all tab state is deep-linkable (`?tab=offers|services|chats`).
- Cross-links always return to the transaction hub.

### Buyer steps

| Step | Where | What happens |
|---|---|---|
| 1. Create RFQ | `/app/buyer/requests/create` | Fill detail, target region, optional providers; live summary; submit. |
| 2. Wait/review applications | Dashboard → `?tab=attention` or request hub → Penawaran | Pending offers are surfaced; supplier profile + rating visible before decision. |
| 3. Accept/reject offer | Request hub | Existing confirmation flow; status reflected immediately. |
| 4. Review service quotations | Request hub → Layanan | One card per service type shows assignment → request → quotation → booking. |
| 5. Accept quotation | Request hub → Layanan | Booking is created automatically; provider gets scheduled work. |
| 6. Monitor delivery & QC | Request hub → Ringkasan, PanenPool, PanenProof | Committed/received/passed/rejected, progress, provider status. |
| 7. Communicate | Request hub → Komunikasi / Chat | Group chat includes buyer, eligible suppliers, and active providers. |
| 8. Close transaction | Request hub → Ringkasan | Confirmation before closing; closed transactions keep history/rating flow. |

## 2. Supplier / farmer flow (implemented)

```mermaid
flowchart TD
  A[/app/supplier dashboard<br/>opportunities + attention/] --> B[/app/supplier/requests<br/>filters/]
  B --> C[/app/supplier/requests/:id<br/>RFQ detail + buyer profile/]
  C -->|submit offer| D[(supplier_offers)]
  A --> E[/app/supplier/contributions<br/>offers + request links/]
  E --> F[/app/supplier/contributions/:id<br/>request asal + batch/chat links/]
  E -->|buyer accepted| G[Konfirmasi komitmen]
  G --> H[(offer committed)]
  H --> I[/app/supplier/batches<br/>delivery + QC/]
  I --> J[/app/supplier/batches/:id/]
  A --> K[/app/supplier/chats/]
```

Implemented improvements:
- Actionable dashboard: open opportunities, active offers, accepted offers needing commitment, batches needing attention.
- Contribution rows and detail now carry `requestId` → “Lihat permintaan asal”.
- Contribution detail can confirm commitment in place and links to Batch & QC and chat.
- Filter page retains full comma/region/quantity filtering but is grouped and labelled.

## 3. Service provider flow (implemented)

```mermaid
flowchart TD
  A[/app/provider dashboard<br/>pending decisions + quotes + bookings/] --> B[/app/provider/assignments<br/>cards show linked service request/]
  B --> C[/app/provider/assignments/:id<br/>assignment + request + booking/]
  C -->|status assigned| D{Accept or reject?}
  D -->|accept| E[(assignment accepted)]
  D -->|reject| F[(assignment rejected<br/>service_request declined)]
  E --> G[/app/provider/requests/:id<br/>quotation form/]
  G -->|submit quotation| H[(quotation submitted<br/>assignment auto-accepted)]
  H --> I[Buyer accepts quotation]
  I --> J[(booking scheduled)]
  J --> K[/app/provider/bookings/:id<br/>status + report/]
  C --> K
  A --> L[/app/provider/chats<br/>provider member of transaction chat/]
  L --> M[/app/provider/chats/:id/]
```

Implemented guarantees:
- Assignment and service request are created together from the RFQ.
- Explicit assignment decision: `Terima penugasan` / `Tolak penugasan` with confirmation.
- Quotation submission implicitly accepts a still-assigned assignment; rejecting after quotation/booking is blocked.
- Rejection marks the linked service request `declined` and removes it from the provider work queue; buyer sees the rejected assignment on the RFQ hub.
- Booking detail links back to the service request; assignment detail links to quotation and bookings.
- New Group Chats include active providers; provider chat routes reuse the same chat UI.

### Assignment state machine

```mermaid
stateDiagram-v2
  [*] --> assigned: buyer selects provider in RFQ
  assigned --> accepted: provider accepts or submits quotation
  assigned --> rejected: provider rejects (no active quotation/booking)
  accepted --> accepted: quotation/booking continues
  assigned --> cancelled: legacy/cancelled flow
  accepted --> cancelled: legacy/cancelled flow
  rejected --> [*]
```

Service request `declined` is set when the provider rejects while the request is still `requested`/`quoted`. Active access (proof, batch, provider visibility, contact visibility) requires `assigned` or `accepted`.

## 4. Admin flow (implemented)

```mermaid
flowchart TD
  A[/app/admin<br/>overview + attention tiles/] --> B[Tab Ringkasan<br/>counts + recent requests]
  A --> C[Tab Permintaan<br/>RFQ monitoring table]
  A --> D[Tab Pengguna & perusahaan<br/>roles, companies, verification]
  A --> E[Tab Booking<br/>service operations]
  B --> F[Attention: pending offers, quotations, active bookings, unverified providers]
  C --> G[Buyer company, RFQ status, pool status, offer counts, deadline]
  D --> H[Account status + verification status]
  E --> I[Booking status across buyer/provider]
```

Implemented guarantees:
- All monitoring lives on one page with URL-synced tabs (`?tab=requests|users|bookings`).
- Attention tiles deep-link to the relevant tab instead of creating new admin routes.
- Existing simple summary labels retained for compatibility (`Pengguna demo`, `RFQ`, `PanenPool`, `Penawaran supplier`).

## 5. Cross-role transaction relationships

```mermaid
flowchart LR
  RFQ[buyer_request] --> POOL[panen_pool]
  RFQ --> ASG[service_assignment]
  ASG --> SR[service_request]
  POOL --> OFFER[supplier_offer]
  OFFER --> BATCH[supply_batch]
  SR --> QUOTE[service_quotation]
  QUOTE --> BOOK[service_booking]
  BOOK --> REPORT[service_report]
  BATCH --> QC[quality_inspection]
  RFQ --> CHAT[group_chat]
  CHAT --> MEMBERS[buyer + suppliers + active providers]
  BOOK --> RATING[optional rating]
  OFFER --> RATING
```

## 6. Error and edge states

| Situation | Implemented behavior |
|---|---|
| Provider rejects before quoting | Assignment `rejected`, service request `declined`, buyer sees it in Layanan tab, provider loses request access. |
| Provider tries to reject after quotation/booking | `409` with a clear message; no data loss. |
| Buyer submits a duplicate service request for the same pool/category | Existing request returned; no duplicate record. |
| RFQ has no provider | No assignments or service requests; request hub shows “Tidak menggunakan Service Provider”; buyer can still close/pool/proof. |
| No offers yet | Hub shows “Belum ada penawaran”; dashboard says waiting; supplier matching is unaffected. |
| No quotations yet | Layanan tab explains the request awaits a provider quotation; buyer can navigate to provider assignment/chat. |
| Transaction closed | Mutating actions are blocked by existing API guards; hub shows closed status and history links. |
| Partial dashboard API failure | Remaining widgets still render; a warning banner names the failed section. |
| Unknown route / role mismatch | Existing 403/404 pages and role guards preserved. |

## 7. What users no longer have to do

- Re-enter location, schedule, and provider selection in a separate service module.
- Hunt for offers at the bottom of a long RFQ page.
- Guess which RFQ a supplier application or provider assignment belongs to.
- Leave chat to find the transaction context.
- Open every request to discover pending decisions.
- Navigate through unrelated modules to move from assignment to quotation to booking.
