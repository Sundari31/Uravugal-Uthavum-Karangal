# Uravugal Uthavum Karangal: planning (spec step 23)

## 1. Requirements in one line
One organisation, two surfaces (public site, admin), and one source of truth for money: an append-only ledger.

## 2. Information the organisation still has to supply
| Item | Why it blocks | Needed by |
|---|---|---|
| Legal form (trust / society / Section 8) and registration number | Gateway onboarding, legal pages | Phase 5 |
| PAN, bank account, gateway KYC documents | Live payments | Phase 5 |
| 80G status | Receipts must not claim tax benefit without it | Phase 5 |
| FCRA status | Keep foreign payments disabled unless registered (confirm with a CA) | Phase 5 |
| Logo, address, phone, email, social links | Site content | Phase 2 |
| Story, vision, mission, team, photo consents | About and Activities pages | Phase 2 / 6 |
| Verified opening balance with evidence | Ledger entry OPENING_BALANCE (default 0) | Phase 4 |
| Restricted-fund policy | Which categories may only fund their own expenses | Phase 4 |
| Privacy, refund and donation policy approval; data protection obligations | Launch | Phase 8 |

## 3. Decisions on gaps in the spec
- **Public names need opt-in.** The form has only "anonymous", but section 15 requires consent. `donations.show_name_publicly` defaults to false.
- **Money is integer paise** (`BIGINT`) everywhere. Format as rupees only in the UI.
- **Cookies across Vercel and Render.** The two are different sites, so auth cookies would be third-party. Production uses a Vercel rewrite of `/api/*` to the backend so the browser sees one origin.
- **Refund after spending** could push a fund below zero. Refunds that exceed the fund's balance need an explicit, reasoned admin override (Phase 5).
- **Public bills** must be a separately uploaded redacted copy; the original stays private.
- **Total donors** counts distinct donor records with at least one verified donation. De-duplicate donors by email, then phone.

## 4. Architecture
```mermaid
flowchart LR
  B[Browser: React SPA] -->|/api/v1| A[FastAPI routes]
  A --> S[Services: finance, payments, documents]
  S --> R[Repositories] --> P[(PostgreSQL)]
  S --> G[Razorpay]
  G -->|signed webhook| A
  S --> O[(R2 / S3 private bucket)]
```

## 5. Entity relationships
```mermaid
erDiagram
  organizations ||--o{ admins : has
  organizations ||--o{ donors : has
  organizations ||--o{ categories : has
  organizations ||--o{ donations : receives
  organizations ||--o{ expenses : spends
  organizations ||--o{ activities : runs
  organizations ||--o{ financial_ledger : records
  organizations ||--o{ financial_reports : publishes
  organizations ||--o{ contact_enquiries : receives
  donors ||--o{ donations : makes
  categories ||--o{ donations : purpose
  categories ||--o{ expenses : classifies
  categories ||--o{ financial_ledger : fund
  donations ||--o{ payments : attempts
  donations ||--o{ refunds : reversed_by
  payments ||--o{ refunds : refunds
  activities ||--o{ expenses : funds
  activities ||--o{ activity_images : shows
  documents ||--o| activity_images : file
  expenses ||--o{ documents : evidence
  donations ||--o{ documents : receipt
  admins ||--o{ audit_logs : performs
  admins ||--o{ auth_sessions : holds
  financial_ledger ||--o| financial_ledger : reverses
```
`webhook_events` stands alone, unique on (provider, event_id).

## 6. API contracts (base `/api/v1`)
Money fields end in `_paise`. Errors: `{"error":{"code","message","details"}}`. Lists: `?page&page_size&sort&q` returning `{items,total,page,page_size}`.

**Public** (never include email, phone, gateway ids, internal notes)
| Endpoint | Returns / accepts | Phase |
|---|---|---|
| GET /organization, /categories, /finance/summary, /statistics | done | 1 |
| GET /donations, /expenses, /expenses/{id}, /finance/monthly, /finance/category-wise | published records and chart series | 4, 7 |
| GET /activities, /activities/{slug} | published only | 6 |
| GET /reports, /reports/{id}/download | published only | 7 |
| POST /contact | name, email, phone?, subject, message | 2 |
| POST /donations | amount_paise, category_id, name, email, phone?, message?, anonymous, show_name, consent; returns reference + access token | 5 |
| POST /payments/create-order, /verify, /webhook; GET /payments/status/{reference} | token-protected | 5 |

**Auth** (Phase 3): login, logout, refresh, me, forgot-password, reset-password.

**Admin** (Phases 3 to 7): the donation, expense and activity endpoints in spec section 12, plus `/admin/dashboard`, `/categories`, `/documents`, `/reports`, `/enquiries`, `/settings`, `/audit-logs`.

## 7. Frontend structure
Layouts: `PublicLayout`, `AdminLayout`. Public routes: `/`, `/about`, `/donate`, `/donate/success`, `/transparency`, `/activities`, `/activities/:slug`, `/reports`, `/contact`, legal pages, 404. Admin routes under `/admin` (lazy loaded, noindex). All HTTP goes through `services/api.js`.

## 8. Transaction lifecycle
```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> paid: verified webhook or gateway fetch
  pending --> failed
  pending --> cancelled
  failed --> paid: later successful attempt
  paid --> partially_refunded
  paid --> refunded
  partially_refunded --> refunded
```
- Offline: `pending` then admin verifies (ledger entry) or rejects (none).
- Expense: `draft` then `posted` (ledger debit) then optionally `reversed` (opposite entry). Publication is separate.
- Exactly once: the ledger has a unique `idempotency_key`, e.g. `donation:<payment_id>`, `fee:<payment_id>`.
- Overspending: take a per-organisation advisory lock, recompute the fund balance, insert, commit.
- Ledger rows cannot be updated or deleted (database trigger).

**Formulas.** net = donations − refunds. expenses = posted expenses + fees (less reversals). available = opening + net + adjustments − expenses. utilisation = expenses / (opening + net + adjustments), 0 if that base is 0 or less.

## 9. Roadmap
1. Foundation (this delivery) 2. Public pages and contact 3. Admin auth 4. Donations, expenses, ledger writes 5. Payments (test mode) 6. Activities and documents 7. Reports and charts 8. Hardening and deployment
