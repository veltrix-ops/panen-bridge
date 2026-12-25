# BUSINESS_WORKFLOW_AUDIT.md — PanenBridge Workflow & Consolidation Audit

> Updated: 25 December 2026
> Focus: relationships between RFQ, PanenPool, supplier applications, service assignments, quotations, bookings, chat, delivery/QC, and admin monitoring.

## 1. Existing business model (preserved)

| Entity | Meaning | Relationships |
|---|---|---|
| `buyer_requests` (RFQ) | Buyer purchase requirement: commodity, quantities, quality, destination, target region, deadline, notes. | Has one `panen_pools`; optional `request_service_assignments`; has `group_chats`. |
| `panen_pools` | Commitment/collection container for an RFQ. | One per RFQ; receives `supplier_offers`, `supply_batches`; anchors service requests/bookings. |
| `supplier_offers` | Supplier application to fulfill a quantity. | Belongs to a pool; status lifecycle submitted → accepted → committed → received. |
| `supply_batches` | Received supply per offer. | Belongs to offer/pool; drives `quality_inspections`. |
| `service_offerings` | Provider service catalog. | Belongs to provider profile; used for directory and category/provider pickers. |
| `request_service_assignments` | Buyer’s chosen provider for a service category on an RFQ. | Unique `(buyer_request_id, service_type)`; now has explicit provider decision state (assigned/accepted/rejected/cancelled). |
| `service_requests` | Actionable service need derived from an RFQ/pool. | Belongs to pool + buyer; provider visibility derives from assignment/service category. |
| `service_quotations` | Provider price/scope proposal for a service request. | Belongs to service request/provider; accepted → creates booking. |
| `service_bookings` | Scheduled service work. | Created automatically on quotation acceptance; carries schedule, payment note, report relation. |
| `service_reports` | Provider fulfillment report. | Belongs to booking; required before reporting completion. |
| `group_chats` | Transaction communication. | Belongs to RFQ/pool; membership includes buyer, eligible suppliers, and assigned/accepted providers. |
| `ratings` | Optional post-transaction ratings. | Bound to an offer or booking after closure. |

Core business distinctions remain intact: **RFQ ≠ application ≠ transaction ≠ service assignment ≠ service request**. The redesign links them; it does not merge the entities.

## 2. Root problems found

### 2.1 The broken service-provider handoff (highest impact)

Current code before the overhaul:

1. Buyer creates RFQ and picks a provider category/company.
2. `POST /api/buyer/requests` inserts `buyer_requests`, `panen_pools`, and `request_service_assignments`.
3. **No `service_requests` row is created.**
4. Provider receives an assignment (`GET /api/providers/assignments`) and sees “Belum ada service request”.
5. Provider cannot quote because quotations require a service request ID.
6. Buyer must navigate to the partner page (or another module), re-enter location/schedule/scope, create a separate service request, then return to the RFQ.
7. The service request is linked to the pool, but the buyer has mentally left the original transaction; provider/buyer must reconcile two records manually.

This is the exact class of fragmentation described in the brief: the provider is part of the purchase request in the buyer’s intent, but the system treats it as a separate service procurement process.

### 2.2 Other disconnected relationships

| Flow | Disconnection | Consequence |
|---|---|---|
| Supplier application → RFQ | Supplier list shows offers but contribution detail had no `requestId` link. | Supplier loses request context when checking status. |
| Service request → RFQ | Provider request detail had no assignment link. | Provider cannot reconcile “which RFQ chose me?”. |
| Assignment → quotation | Assignment detail showed linked requests only as a list with no primary action. | Provider needs extra navigation to quote. |
| Booking → transaction | Buyer booking detail did not link back to the RFQ hub; provider booking did not link to the service request. | Back-and-forth and duplicated lookup. |
| Chat → providers | Group chat creation added suppliers only; provider member role existed in schema but was never populated. | Provider could not coordinate inspection/logistics in the transaction chat. |
| Admin → operations | Admin page only counted rows; no user/company or request detail. | Operational issues required DB access. |

### 2.3 Duplicate / conflicting records risk

- Manual `POST /api/service-requests` could create a second service request for the same `(pool, serviceType)` after an automatic one existed.
- The RFQ form’s provider picker and the separate service request form both accepted provider/category choices with no shared source of truth.
- Assignment status had only `assigned`/`cancelled`; provider acceptance/rejection was not represented, so the buyer could not distinguish “waiting for provider” from “accepted but not quoted”.

## 3. Consolidation implemented

### 3.1 RFQ creation becomes a single source of service needs

`POST /api/buyer/requests` now, in one DB transaction:

1. Inserts the RFQ and PanenPool.
2. Inserts assignments for selected categories/providers.
3. Builds one service-request draft per assignment via `shared/serviceRequests.ts`:
   - `location` = target region (district, regency, province) with destination fallback;
   - `requiredSchedule` = RFQ deadline;
   - `scope` = readable statement containing service type, RFQ title, quantity/unit, and buyer notes;
   - `status` = `requested`.
4. Merges selected service types into `buyer_requests.required_services` and sets `use_service_provider = true`.
5. Returns `{ requestId, poolId }`.

Result: the provider receives both the assignment and an actionable service request in the same transaction. The buyer does not re-enter data. The provider can accept the assignment and quote immediately.

### 3.2 Idempotent service-request creation

- `POST /api/service-requests` still exists for backward compatibility.
- If a service request already exists for the same `(pool, serviceType)`, the endpoint returns the existing request with HTTP 201 instead of creating a duplicate.
- Assignment conflict logic remains: a category cannot be silently reassigned to a different provider through the legacy endpoint.

### 3.3 Explicit provider decision on assignments

`request_service_assignments.status` now supports:

| Status | Meaning | Buyer sees |
|---|---|---|
| `assigned` | Provider has not responded yet. | “Ditugaskan”; dashboard attention if no linked service request progress. |
| `accepted` | Provider accepted or sent a quotation. | “Diterima provider”; quotation flow enabled. |
| `rejected` | Provider declined; linked pending service request becomes `declined`. | “Ditolak provider” on the RFQ hub; request disappears from provider work queue. |
| `cancelled` | Historical/inactive assignment. | “Dibatalkan”. |

Rules preserved / added:

- Only the owning provider can accept/reject an assignment.
- Accept is idempotent for `accepted`; rejected/cancelled cannot be accepted.
- Reject is allowed only while `assigned`; it is blocked if a submitted/accepted quotation or booking exists.
- Sending a quotation automatically moves `assigned` → `accepted` (provider implicitly accepts by quoting).
- Buyer accepting a quotation also guarantees the assignment is `accepted`.
- Access-control queries (proof view, batches, chat eligibility, provider visibility, contact visibility) now treat `assigned` and `accepted` as active; `rejected`/`cancelled` lose access.

### 3.4 Transaction chat includes service providers

- Buyer-created Group Chats now add:
  - buyer,
  - suppliers with eligible offers,
  - providers with active assignments (`assigned`/`accepted`) on that RFQ.
- Provider UI gets `/app/provider/chats` + detail routes; provider chat detail links back to the assignment/request workspace.
- Historical seed chat is unchanged (buyer + supplier) to preserve seed verification; new chats include providers.

### 3.5 UI consolidation around the transaction

- Buyer transaction hub (`/app/buyer/requests/:id`) is the canonical source for:
  - original RFQ details and quality/region/deadline;
  - progress (commitment, received, QC pass, shortfall);
  - supplier offers and decisions;
  - provider assignments, linked service requests, quotations, bookings;
  - Group Chat(s);
  - next action, close request.
- Default tab is selected by attention state: pending offers → Penawaran; pending quotations → Layanan; otherwise Ringkasan.
- Cross-links: hub ↔ PanenPool ↔ PanenProof ↔ booking detail; provider assignment ↔ service request ↔ booking; supplier contribution ↔ RFQ ↔ batches.
- Tab state is synced to `?tab=` so back/refresh/deep links preserve context.

### 3.6 Dashboards answer three questions

| Dashboard | What is happening | What needs attention | What to do next |
|---|---|---|---|
| Buyer | Active RFQs, bookings, services | Pending offers, quotations, services without bookings | Review offer/quotation, open transaction, create RFQ |
| Supplier | Open opportunities, active offers, batches | Commitments to confirm, offers awaiting buyer, batches needing QC | Search RFQs, confirm commitment, open batch |
| Provider | Assignments, service requests, bookings | New assignments, requests without quotation, bookings needing reports | Accept/reject assignment, quote, update booking |
| Admin | Users/companies, RFQs, bookings, counts | Pending offers, waiting quotations, active/disputed bookings, unverified providers | Open monitoring tabs and inspect records |

## 4. Data / API changes

| Change | Location |
|---|---|
| Auto service request draft builder + tests | `shared/serviceRequests.ts`, `shared/serviceRequests.spec.ts` |
| RFQ creation auto-provisions service requests, merges required services | `server/routes/buyerRequests.ts` |
| Buyer request list counts | `server/routes/buyerRequests.ts`, `shared/dto.ts` |
| Idempotent service-request creation | `server/routes/serviceRequests.ts` |
| Quotation auto-accepts assignment | `server/routes/serviceRequests.ts` |
| Assignment accept/reject endpoints | `server/routes/providers.ts` |
| Assignment status enum values | `server/db/schema.ts`, `database/schema.sql` |
| Active assignment status constant + labels | `shared/status.ts` |
| Provider membership in new chats | `server/routes/buyerRequests.ts` |
| Supplier offer list returns `requestId`/commodity | `server/routes/offers.ts` |
| Admin monitoring DTO/repository/route | `shared/dto.ts`, `server/repositories/adminOverview.ts`, `server/routes/admin.ts` |

No new tables. No duplicated service requests. No destructive migration: `db:init` recreates the enum/seed.

## 5. Decisions documented instead of invented

1. **Auto-created service scope/schedule**: buyer has no per-service scope editor in the MVP. The system derives `location`, `requiredSchedule`, and `scope` from the RFQ; providers refine scope/price/schedule through quotations. This avoids blocking the flow without inventing a new approval hierarchy.
2. **Reassignment after provider rejection**: not implemented in the UI. The data model supports a new assignment, but buyer-initiated reassignment would need a new approval/notification flow. Documented as a P1 backlog item instead of silently changing statuses.
3. **Assignment accept/reject vs quotation**: accept/reject is now explicit but optional for quoting; sending a quotation is an implicit acceptance. Rejection is blocked after an active quotation/booking to avoid erasing committed work.
4. **Provider rejection effect**: linked service request becomes `declined`; any submitted quotation is blocked beforehand by the reject guard. No silent reassignment.
5. **Group chat membership**: providers are added only when actively assigned/accepted; historical chats are not rewritten. Rejecting after chat creation does not retroactively remove a member (history remains intact), which matches transactional chat expectations.
6. **Service requests created before this change**: legacy assignments without a service request remain visible; the assignment detail explains that the buyer has no linked service request yet. A backfill script was not added because seed verification expects the original 3 service requests; runtime creation is idempotent for new RFQs.

## 6. Verification evidence

| Command | Result |
|---|---|
| `npm run qa:overhaul` | **49/49** — auto service requests, idempotency, provider visibility, quotation, booking, provider chat, assignment accept/reject, admin overview, role boundaries. |
| `npm run qa:overhaul:ui` | **91/91** — grouped navigation, dashboards, transaction tabs, RFQ flow, provider decision UI, provider chat, admin tabs, 390 px responsive. |
| `npm run qa:phase7:api` | **108/108** — existing end-to-end rehearsal still passes with consolidated membership/assignment behavior. |
| `npm run qa:phase7:ui` | **293/293** — existing UI regression suite still passes. |
| `npm run api:verify` | **43/43** read-only API verification. |
| `npm run ui:check` | **115/115** responsive/logout/role checks. |
| `npm run db:verify` | **86/86** seed consistency. |
| `npm run test` | **80/80** unit tests (12 files), including new auto-service-request draft tests. |
| `npm run typecheck` / `npm run build` | Clean. |

## 7. Remaining business gaps (explicit backlog)

- Buyer cannot edit an RFQ or service scope after submission (existing P4.4 stub).
- No notification system for assignment/quotation/booking events (P1).
- No provider-initiated “capacity unavailable” reason capture; rejection is a status only.
- No buyer reassignment UI after provider rejection.
- Provider service-offering management page is still read-only/directory-driven (known Phase 7 gap).
- Attachment/photo upload remains placeholder (no storage), as before.
- Billing/payment remains informational, not a financial ledger.
