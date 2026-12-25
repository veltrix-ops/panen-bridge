# UX_AUDIT.md — PanenBridge UI/UX Audit

> Updated: 25 December 2026
> Scope: `/app/*` application area (buyer, supplier, service provider, admin). Landing page `/` preserved unchanged.
> Evidence: code inspection of `src/router`, `src/layouts`, `src/pages`, `server/routes`, static scan (`web_ux_static_scan.py`), route crawl and Playwright checks (`qa:phase7:ui`, `qa:overhaul:ui`, `ui:check`).

## 1. Design read

| Dimension | Value |
|---|---|
| Product type | Agricultural B2B marketplace + operations workflow (RFQ → PanenPool → PanenProof → PanenPartner). |
| Audience | Indonesian buyers/exporters, farmer groups/suppliers, service provider companies (QC, logistics, hub, drying), platform admin. |
| Job to be done | Move one purchase request from discovery to supplier applications, commitments, service fulfillment, delivery/QC, and closure without losing context. |
| Maturity | Working MVP with real session auth, seeded demo data, and existing API contracts. |
| Visual register | Trustworthy, operational, data-dense; agricultural identity through green/harvest accents, Plus Jakarta Sans + Inter, quiet surfaces. |

## 2. Prioritized findings

| ID | Severity | Area | Finding (before) | User impact | Resolution |
|---|---|---|---|---|---|
| UX-01 | P1 | Workflow | Buyer selected a service provider during RFQ creation, but the system only stored `request_service_assignments`. No `service_requests` existed, so the provider saw an assignment but could not quote. Buyer had to re-enter the request in the separate service module. | Blocked the promised end-to-end flow; duplicate data entry; provider dead end. | Auto-create a linked service request per RFQ assignment inside the RFQ transaction (`server/routes/buyerRequests.ts`, `shared/serviceRequests.ts`). Manual POST is now idempotent. |
| UX-02 | P1 | Navigation | Buyer navigation was a flat 8-item list mixing discovery, RFQ, services, chat, history, and account; “Permintaan (RFQ)” and “Buat permintaan” were separate top-level items. Provider navigation split assignments, service requests, and bookings into unrelated silos. | Users could not predict where a task lived; repeated back-and-forth. | Role-grouped sidebar with primary action (`src/app/navigation.ts`, `src/layouts/AppLayout.vue`). Every route path preserved. |
| UX-03 | P1 | Dashboard | Buyer dashboard showed global demo totals plus four navigation buttons; it answered neither “what needs me?” nor “what next?”. Supplier dashboard was only two links. | Users had to inspect every list to discover pending work. | Actionable dashboards: attention queue + KPI tiles + connected lists for buyer, supplier, and provider. |
| UX-04 | P1 | Transaction | Buyer request detail was a long stack: details, providers, quotations, service requests, bookings, chats, then offers at the very bottom. Offers requiring a decision were easy to miss; no next-step guidance. | Slow decisions; users missed supplier offers and quotation approvals. | Rebuilt as a transaction hub with tabs (Ringkasan, Penawaran supplier, Layanan, Komunikasi), smart default tab, progress timeline, and action alerts. |
| UX-05 | P2 | Provider workflow | Provider assignment detail had no decision step; “accept/reject assignment” was not modelled. Provider could not communicate in transaction chat. | Provider could not confirm capacity or coordinate fulfillment; buyer had no explicit rejection signal. | Added provider assignment accept/reject endpoints and UI; quoting automatically accepts; assigned providers join new Group Chats. |
| UX-06 | P2 | Data visibility | Buyer request list exposed no counts of pending offers/quotations/services; buyer could not prioritise. | Repeated opening of every request. | Added `offerCount`, `pendingOfferCount`, `pendingQuotationCount`, `serviceAssignmentCount`, `serviceRequestCount` to `GET /api/buyer/requests`; audience tabs and badges in UI. |
| UX-07 | P2 | Discovery → transaction | Supplier contribution detail had no link back to the originating RFQ; `GET /api/offers/my` did not include `requestId`. | Suppliers lost the request context while checking application status. | Added `requestId`/commodity to `/offers/my`, links to “permintaan asal” and Batch & QC from contribution detail/list. |
| UX-08 | P2 | Admin | Admin page was a single grid of count cards, no user/company or request monitoring. | Operational issues could not be inspected without database access. | New `GET /api/admin/overview` and tabbed monitoring page (Ringkasan, Permintaan, Pengguna & perusahaan, Booking) with attention tiles. |
| UX-09 | P2 | State/URL | Tabs and filters could not be deep-linked or restored via back/refresh. | Broken back behaviour; shared links lost context. | Buyer request filter tabs, transaction hub tabs, and admin tabs now sync to `?tab=`. |
| UX-10 | P2 | Forms | RFQ form used unstyled raw controls, mixed English/Indonesian labels (`Minimum offer quantity`, `Target quantity`), no live summary, and required a separate “add” step even after choosing a provider. | Higher error rate, uncertainty about what will be submitted, duplicate selection steps. | Rebuilt form: grouped cards, live sticky summary, provider auto-add + remove, clear cost note, inline error summary, auto-provisioning explanation. Existing field names kept to preserve API/QA compatibility. |
| UX-11 | P2 | Customer-facing language | Status labels were accurate but disconnected from next actions; provider assignment “Ditugaskan” was the only state. | Users saw state without knowing who should act. | Added action-centric labels, alerts, empty states with a next CTA; assignment status now distinguishes `assigned`, `accepted`, `rejected`, `cancelled`. |
| UX-12 | P2 | Cross-links | Booking detail did not return to the transaction hub; provider booking did not return to the service request; provider assignment detail did not prioritise the linked request. | Users had to use browser back and remember context. | Direct links added across RFQ hub ↔ bookings ↔ service requests ↔ assignments. |
| UX-13 | P3 | Duplicate paths | Two “Lihat PanenPool” links appeared on the RFQ detail page. | Slight redundancy; strict link locators found ambiguity. | Removed duplicate footer link; header keeps one canonical link. |
| UX-14 | P3 | Accessibility baseline | Icon-only labels, missing skip link in app shell, no `aria-current`, button `type` and autocomplete gaps across legacy views. | Keyboard/screen-reader friction. | App shell skip link, `aria-current="page"`, labelled navigation, tab keyboard navigation, `aria-selected`/`aria-controls`, visible focus styles, `touch-action`, mobile drawer semantics; autocomplete added to main new forms. Legacy landing/history scan items documented as backlog. |

## 3. Navigation audit (before)

- Buyer: 8 flat links; `Permintaan (RFQ)` and `Buat permintaan` duplicated intent; service providers and bookings sat at the same level as chat/history; no grouping.
- Supplier: dashboard duplicated its own links; no actionable state; contribution detail lacked the request link.
- Provider: `Penugasan`, `Permintaan layanan`, and `Booking` looked like three separate businesses though they represent one lifecycle; no chat access.
- Admin: one page, no route to inspect users or requests.
- Active state was prefix-based but not announced (`aria-current` absent); mobile drawer had no dialog semantics or scroll containment.

## 4. Interaction & cognitive-load audit

- **Must remember information from another page**: buyer had to remember RFQ details to create a service request; provider had to infer which assignment a service request belonged to. Resolved with explicit links and auto-created requests.
- **Unclear status meaning**: states existed without next-action framing. Resolved with attention cards, action alerts, timeline, and helper text; tone tokens (`success`, `warning`, `danger`, `neutral`) remain consistent.
- **Repeated actions**: choosing a provider then clicking “Tambahkan” was required; now selecting a provider commits the selection and shows it in the summary, with an explicit remove action.
- **Too many choices at once**: RFQ form is now grouped into Detail permintaan → Wilayah target → Service Provider → Catatan, with a sticky live summary. Buyer request detail now shows one tab at a time.
- **Empty/loading/error states**: dashboards use partial-failure alerts (Promise.allSettled); request hub/offer/quotation actions show inline errors; destructive close/reject actions have confirm steps; empty lists include a next action.

## 5. Design system applied

Source tokens remain in `src/styles/tokens.css` (single source). Additions: `surface-muted`, `border-strong`, `harvest`/`harvest-soft`, `info`/`info-soft`, `radius-xl`, `shadow-panel`. No raw hex values added in pages.

New shared primitives (`src/components/ui/`):

| Component | Purpose |
|---|---|
| `PageHeader.vue` | One H1, eyebrow, description, back link, meta/actions slots. |
| `SectionCard.vue` | Consistent section container with title/description/actions/footer. |
| `StatTile.vue` | KPI tile with tone, icon, optional navigation. |
| `AppAlert.vue` | Semantic info/success/warning/danger banner, `role=alert` for errors, action slot. |
| `AppTabs.vue` | Accessible tab list (arrow/Home/End keyboard, `aria-selected`, `aria-controls`, count/tone badges, horizontal scroll on mobile). |
| `AppTextarea.vue` | Labelled textarea with error/hint and `aria-describedby`. |
| `field-*` utilities in `main.css` | Consistent labels, inputs, selects, textareas, focus rings, disabled states. |

Visual direction: operational, calm, border-led surfaces, one green primary, harvest amber only for attention, no gradients/decorative cards, no new animation beyond existing reduced-motion-safe transitions. Landing page tokens/components untouched.

## 6. Accessibility, keyboard, responsive checks

- App shell: skip link to `#main`, semantic `<nav aria-label>`, `aria-current="page"`, desktop + mobile navigation, drawer `role="dialog"` + `aria-modal`, `aria-expanded` on menu trigger, Escape closes.
- Tabs: `role="tablist"`, roving `tabindex`, ArrowLeft/Right/Home/End, `aria-selected`, tabpanel associations.
- Forms: persistent visible labels (no placeholder-only labels), `aria-invalid`/`aria-describedby` on `AppInput`/`AppSelect`/`AppTextarea`, error text near fields, `autocomplete="off"` on non-auth operational inputs, submit buttons show progress labels and disable during requests.
- Icons decorative with `aria-hidden="true"`; icon-only buttons carry `aria-label`.
- Responsive: horizontal-scroll tables have wrappers; long text uses `min-w-0`/truncate where appropriate; landscape/portrait tested at 360, 390, 768, 1280, 1440; no horizontal overflow on hub, dashboards, provider assignments.
- Motion: existing `prefers-reduced-motion` global rule kept; only compositor-friendly colour/transform transitions added.
- Touch: `touch-action: manipulation` on interactive elements; mobile drawer uses `overscroll-contain`.

## 7. Static scan summary (`web_ux_static_scan.py`)

The scanner reports mostly generic P1/P2 rule hits across the existing codebase: inputs without explicit `autocomplete`, buttons whose `type` attribute is on a following line (false positives for multiline Vue templates — a tag-level check confirmed all `<button>` tags now carry `type`), and legacy landing/history/rating forms. New shared forms received `autocomplete="off"` where applicable. Remaining scanner items are tracked in `IMPLEMENTATION_ROADMAP.md` as backlog and do not block the consolidated flows.

## 8. Deliberately not changed / remaining risks

- Landing page `/` and its sections remain intact per preservation rule.
- No global dark theme, no skeleton-shimmer system, no new dependency.
- Existing copywriting in landing/history/profile was not rewritten beyond consistency fixes.
- The visual identity intentionally evolves inside the existing green/surface token family rather than replacing it; this protects the landing identity and avoids a visual split between marketing and app.
- Real-time chat remains polling-based (5 s) as before.
- Provider chat is available only for chats created after a provider assignment; historical seed chat remains buyer + supplier only (seed data contract preserved).
