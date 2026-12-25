# NAVIGATION_ARCHITECTURE.md — PanenBridge Information Architecture

> Updated: 25 December 2026
> Implemented in `src/app/navigation.ts`, `src/layouts/AppLayout.vue`, and `src/router/index.ts`.

## 1. Principles

1. Navigation reflects **responsibility**, not page technology.
2. One primary action per role where a clear dominant task exists.
3. No duplicate paths to the same task in the sidebar.
4. Related transaction surfaces live under the same group and cross-link.
5. Existing route paths are preserved so deep links, QA scripts, and bookmarks keep working.
6. Role identity and current section are always visible.
7. Mobile uses the same information architecture, not a separate menu.

## 2. Shared app shell

| Element | Behavior |
|---|---|
| Brand | Links to the role home (`ROLE_HOME`), keeping users inside their workspace. |
| Workspace label | “Ruang kerja pembeli/pemasok/mitra layanan/admin” + demo tag. |
| Primary action | Buyer: single “Buat permintaan” CTA inside navigation (one link only). |
| Groups | Short sentence-case labels (Ringkasan, Pengadaan, Transaksi, Layanan, Komunikasi, Akun, Platform). |
| Active state | `bg-primary-soft` + `aria-current="page"`; exact routes use exact match, detail routes use prefix match. |
| Topbar | Role / active nav item, optional workflow reminder, signed-in user name. |
| Account footer | Initials avatar, name, role label, logout. |
| Mobile | Sticky header with brand + menu button (`aria-label="Buka navigasi dashboard"`); drawer is a modal dialog with Escape close and scroll containment. |
| Skip link | First focusable element jumps to `#main`. |

`AppLayout` wraps all `/app/*` role routes; `AuthLayout` and the public landing page are unchanged.

## 3. Role navigation

### Buyer

| Group | Item | Route | Purpose |
|---|---|---|---|
| Ringkasan | Dashboard | `/app/buyer` | Actions, KPIs, active transactions |
| Ringkasan | Permintaan (RFQ) | `/app/buyer/requests` | All buyer requests with attention/filter tabs |
| Primary CTA | Buat permintaan | `/app/buyer/requests/create` | Single creation entry point |
| Pengadaan | Mitra layanan | `/app/buyer/partners` | Provider directory |
| Pengadaan | Booking layanan | `/app/buyer/bookings` | Scheduled service work/reports |
| Komunikasi | Chat | `/app/buyer/chats` | Transaction conversations |
| Akun | Riwayat | `/app/buyer/history` | Closed transactions + ratings |
| Akun | Profil | `/app/profile` | Identity/reputation |

### Supplier / farmer

| Group | Item | Route | Purpose |
|---|---|---|---|
| Pasar | Dashboard | `/app/supplier` | Opportunities, offers, attention |
| Pasar | Cari permintaan | `/app/supplier/requests` | Filterable open RFQs |
| Transaksi | Kontribusi saya | `/app/supplier/contributions` | Offers, commitments, request links |
| Transaksi | Batch & QC | `/app/supplier/batches` | Delivery and quality results |
| Komunikasi | Chat | `/app/supplier/chats` | Transaction conversations |
| Akun | Riwayat | `/app/supplier/history` | Closed contributions + ratings |
| Akun | Profil | `/app/profile` | Supplier reputation |

### Service provider / mitra layanan

| Group | Item | Route | Purpose |
|---|---|---|---|
| Operasional | Dashboard | `/app/provider` | Assignment decisions, quotations, bookings |
| Operasional | Penugasan | `/app/provider/assignments` | RFQ assignments + linked service requests |
| Layanan | Permintaan layanan | `/app/provider/requests` | Actionable service requests + quotation |
| Layanan | Booking | `/app/provider/bookings` | Scheduled work, status, reports |
| Komunikasi | Chat | `/app/provider/chats` | Provider-visible transaction chat (new) |
| Akun | Riwayat | `/app/provider/history` | Closed service work + ratings |
| Akun | Profil | `/app/profile` | Company profile/reputation |

### Admin

| Group | Item | Route | Purpose |
|---|---|---|---|
| Platform | Ringkasan | `/app/admin` | Monitoring with tabs: overview, requests, users & companies, bookings |

Admin has no public profile (existing behavior). Monitoring uses query-synced tabs (`?tab=requests|users|bookings`) rather than separate routes.

## 4. Route map (all preserved)

| Area | Routes |
|---|---|
| Public | `/`, `/login`, `/403`, `/:pathMatch(.*)*` |
| Buyer | `/app/buyer`, `/app/buyer/requests`, `/app/buyer/requests/create`, `/app/buyer/requests/:id`, `/app/buyer/pools/:id`, `/app/buyer/proof/:id`, `/app/buyer/partners`, `/app/buyer/partners/:id`, `/app/buyer/bookings`, `/app/buyer/bookings/:id`, `/app/buyer/chats`, `/app/buyer/chats/:id`, `/app/buyer/history` |
| Supplier | `/app/supplier`, `/app/supplier/requests`, `/app/supplier/requests/:id`, `/app/supplier/contributions`, `/app/supplier/contributions/:id`, `/app/supplier/batches`, `/app/supplier/batches/:id`, `/app/supplier/chats`, `/app/supplier/chats/:id`, `/app/supplier/history` |
| Provider | `/app/provider`, `/app/provider/assignments`, `/app/provider/assignments/:id`, `/app/provider/requests`, `/app/provider/requests/:id`, `/app/provider/bookings`, `/app/provider/bookings/:id`, `/app/provider/chats`, `/app/provider/chats/:id`, `/app/provider/history` |
| Shared | `/app/profile`, `/app/profile/:userId` |
| Admin | `/app/admin` |

New routes added: `/app/provider/chats` and `/app/provider/chats/:id` (role: `service_provider`). No existing route was removed or renamed.

## 5. Deep-link and state rules

| Surface | State in URL |
|---|---|
| Buyer request list filter | `?tab=attention|active|done` (`all` removes query) |
| Buyer transaction hub | `?tab=offers|services|chats` (`overview` removes query) |
| Admin monitoring | `?tab=requests|users|bookings` (`overview` removes query) |
| Provider request status filter | component state (server filter); unchanged legacy behavior |
| Booking status filter | component state (server filter); unchanged legacy behavior |

Navigation preserves scroll restoration (existing router behavior) and closes the mobile drawer on every route change.

## 6. Naming and language

UI language is Indonesian. The conventional module names (PanenPool, PanenProof, PanenPartner) remain visible as context, but navigation labels describe user goals rather than internal modules:

- “Permintaan (RFQ)” instead of “PanenPool Buyer”.
- “Kontribusi saya” instead of “Offer”.
- “Penugasan” and “Permintaan layanan” distinguish the buyer-selected assignment from the actionable request.
- “Booking layanan” / “Batch & QC” describe the work to be done.
- Status labels come from `shared/status.ts` and now distinguish assignment decision states.

## 7. Consistency rules for future pages

1. Use `PageHeader` with one `<h1>`; include back link for detail pages.
2. Use `SectionCard` for grouped content; one primary action per card header.
3. Use `AppTabs` for sibling views; sync selection to the URL when it is meaningful state.
4. Use `StatusBadge` + `statusMeta(domain,status)`; never hardcode status colors.
5. Use `field-*` utilities or shared form primitives; labels must remain visible.
6. Provide loading, empty, error, and partial-failure states.
7. Add the page to the correct role group, not to a generic “other” menu.
8. Cross-link detail surfaces back to the owning transaction/hub.
