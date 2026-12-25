# IMPLEMENTATION_ROADMAP.md — PanenBridge UI/UX Overhaul Progress

> Updated: 25 December 2026
> All items marked **Done** are implemented in the repository and covered by automated verification.

## 1. Status overview

| Phase | Scope | Status |
|---|---|---|
| 0 | Deep project understanding (routes, roles, APIs, schema, seed, landing) | Done |
| 1 | UI/UX audit, business workflow audit, current/proposed flows, IA design | Done |
| 2 | Backend workflow consolidation (auto service requests, idempotency, assignment decisions, provider chat, admin overview) | Done |
| 3 | Design system: tokens, primitives, form utilities, layout shell | Done |
| 4 | Navigation architecture per role + provider chat routes | Done |
| 5 | Buyer dashboards, request list, RFQ form, transaction hub | Done |
| 6 | Supplier dashboard, contributions/detail, request detail, list filters | Done |
| 7 | Provider dashboard, assignments/detail, requests/detail, bookings/detail, chat | Done |
| 8 | Admin monitoring page + API | Done |
| 9 | URL-synced tabs, cross-links, responsive and accessibility pass | Done |
| 10 | End-to-end verification + regression suites + documentation | Done |

## 2. Backend changes (implemented)

### 2.1 RFQ → provider consolidation

- `shared/serviceRequests.ts` — pure draft builder (`deriveServiceLocation`, `buildAutoServiceRequestDraft`) with unit spec `shared/serviceRequests.spec.ts`.
- `server/routes/buyerRequests.ts`
  - `POST /api/buyer/requests` creates assignment + linked `service_requests` inside one transaction.
  - `required_services` merged with assignment categories; `use_service_provider` reflected.
  - `GET /api/buyer/requests` returns action counts: `offerCount`, `pendingOfferCount`, `pendingQuotationCount`, `serviceAssignmentCount`, `serviceRequestCount`.
  - Group Chat creation adds active providers (assigned/accepted) alongside buyer and eligible suppliers.
- `server/routes/serviceRequests.ts`
  - `POST /api/service-requests` idempotent for same pool/category.
  - Quotation submission auto-moves assigned → accepted.
  - Quotation acceptance sets/keeps assignment accepted.
- `server/routes/providers.ts`
  - `POST /api/providers/assignments/:id/accept`
  - `POST /api/providers/assignments/:id/reject` (guards active quotation/booking; marks linked requested/quoted service request `declined`).
- `server/db/schema.ts`, `database/schema.sql` — assignment status enum extended: `assigned`, `accepted`, `rejected`, `cancelled`.
- `shared/status.ts` — labels/tone for assignment states + `ACTIVE_SERVICE_ASSIGNMENT_STATUSES`.
- Access-control filters updated to active assignment states: `server/routes/batches.ts`, `server/routes/pools.ts`, `server/repositories/profiles.ts`, `server/repositories/serviceRequests.ts`.
- `server/routes/offers.ts` — `/offers/my` includes `requestId` and `commodity`.
- `server/repositories/adminOverview.ts` + `server/routes/admin.ts` + `shared/dto.ts` — role-protected admin overview (counts, attention, recent requests/bookings, users/companies).

### 2.2 Compatibility

- Existing endpoints, DTO fields, seed data, and route paths preserved.
- `db:init` applies the extended assignment enum via `database/schema.sql`.
- Existing seed consistency contract retained (86/86 `db:verify`).
- Phase 7 API/UI suites updated only where the intended behavior changed (provider chat membership, tab-based offer view) and pass fully.

## 3. Frontend changes (implemented)

### 3.1 Design system and shell

- `src/styles/tokens.css` — semantic additions (`surface-muted`, `border-strong`, harvest/info roles, radius-xl, panel shadow). Existing tokens untouched.
- `src/styles/main.css` — form field utilities (`field-label/input/select/textarea/hint`), `app-panel`, touch-action baseline, tap highlight; reduced-motion preserved.
- New primitives: `PageHeader.vue`, `SectionCard.vue`, `StatTile.vue`, `AppAlert.vue`, `AppTabs.vue`, `AppTextarea.vue`.
- `src/app/navigation.ts` — grouped nav per role, icons, descriptions, primary action config.
- `src/layouts/AppLayout.vue` — workspace label, grouped sidebar, buyer primary CTA, `aria-current`, topbar context, avatar footer, skip link, modal mobile drawer.

### 3.2 Buyer

- `BuyerDashboardPage.vue` — attention queue, KPI tiles, active requests, services/bookings, quick actions; partial API failure handling.
- `BuyerRequestsPage.vue` — URL-synced attention/active/done tabs, counts, next-step text, single CTA.
- `BuyerRequestCreatePage.vue` — grouped RFQ form, target region cascades, provider picker with auto-select/remove, preview/rating, cost note, auto-service-request explanation, sticky live summary, client+server validation.
- `BuyerRequestDetailPage.vue` — transaction hub with Ringkasan / Penawaran supplier / Layanan / Komunikasi tabs, smart default tab, URL sync, progress timeline, next-action alerts, all existing offer/quotation/close/chat actions preserved.
- `BuyerBookingsPage.vue`, `BuyerBookingDetailPage.vue` — shared header and links back to the transaction hub.

### 3.3 Supplier

- `SupplierDashboardPage.vue` — KPI tiles, attention queue, offer list, latest opportunities.
- `SupplierContributionsPage.vue` — action alert, request/ batch/chat links, preserved confirm commitment flow.
- `SupplierContributionDetailPage.vue` — request link, confirm commitment action, next-step links.
- `SupplierRequestsPage.vue` — shared header, grouped filters, count badge, clearer cards; filter labels preserved.
- `SupplierRequestDetailPage.vue` — buyer profile, service provider/cost note, existing offer info, improved offer form + success/error states.

### 3.4 Provider

- `ProviderDashboardPage.vue` — assignment decision alert, quotation alert, KPI tiles, unified assignment + service request list, bookings.
- `ProviderAssignmentsPage.vue` — linked service request context, accept/reject CTA, quotation CTA.
- `ProviderAssignmentDetailPage.vue` — explicit Terima/Tolak penugasan flow with confirmation, accepted/rejected states, linked request & booking.
- `ProviderRequestsPage.vue` — actionable list, assignment link, quotation state.
- `ProviderRequestDetailPage.vue` — assignment link, booking card, quotation form with implicit-accept note.
- `ProviderBookingsPage.vue`, `ProviderBookingDetailPage.vue` — shared header, links to service request/chat.
- `ChatListPage.vue`, `ChatDetailPage.vue` — provider area support + shared header; buyer/supplier behavior preserved.
- `src/router/index.ts` — provider chat routes added.

### 3.5 Admin

- `AdminOverviewPage.vue` — summary cards, attention tiles, URL-synced tabs: Ringkasan, Permintaan, Pengguna & perusahaan, Booking; responsive tables.

## 4. Testing and verification

| Test / command | Result |
|---|---|
| `npm run typecheck` (`vue-tsc --noEmit`) | Pass |
| `npm run test` | **80/80** tests, 12 files |
| `npm run build` | Pass |
| `npm run db:init` | 9 users, 6 offers, 5 batches, 9 regions, 2 assignments, 1 chat, 4 ratings, 2 closed transactions |
| `npm run db:verify` | **86/86** |
| `npm run api:verify` | **43/43** |
| `npm run ui:check` | **115/115** (360–1440 responsive) |
| `npm run qa:phase7:api` | **108/108** |
| `npm run qa:phase7:ui` | **293/293** |
| `npm run qa:overhaul` | **49/49** (new consolidation API verification) |
| `npm run qa:overhaul:ui` | **91/91** (new UI flow verification) |

New scripts:

- `scripts/verify-overhaul.ts` — RFQ → auto service request → provider accept/quote → booking → provider chat → assignment reject → admin overview → role boundaries.
- `scripts/ui-check-overhaul.ts` — grouped nav, dashboards, hub tabs, RFQ form, provider decision UI, provider chat, admin tabs, 390 px responsive, console-error and overflow checks.

Test-order note: `qa:*` mutation scripts and `ui:check` write data; run `npm run db:init` afterward to restore the demo seed. Restart the API between long QA runs to reset the in-memory login rate-limit window.

## 5. Remaining backlog (not part of this completed overhaul)

| Priority | Item | Notes |
|---|---|---|
| P1 | Buyer reassignment after provider rejection | No silent reassignment was invented; requires product decision + notification. |
| P1 | Notifications (in-app/email) for assignment, quotation, booking, report events | Current dashboards surface action queues without push. |
| P1 | RFQ / service scope editing before commitment | Existing `PATCH` stub remains. |
| P1 | Provider service offering management UI | Directory data remains seeded/read-only. |
| P2 | Backfill service requests for legacy assignments lacking one | Seed contract expects 3 service requests; new flow is idempotent. |
| P2 | Batch photo upload storage | Placeholder, pre-existing. |
| P2 | Real-time chat transport | Polling every 5 s preserved. |
| P2 | Static scanner legacy findings | Autocomplete/button-type/alt items in landing, history, and rating components not all touched to protect landing stability. |
| P3 | Dark theme, virtualized long lists, advanced analytics | Not needed for current dataset/requirements. |
