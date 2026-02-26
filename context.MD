# CAISSE PROJECT – GLOBAL CONTEXT (for Codex / JetBrains AI)

## 0) Repository layout (monorepo)
Root folder: `caisse/`
- `caisse/back`  : Symfony 6.4 LTS backend, API Platform 3, JWT-secured API + EasyAdmin (/admin)
- `caisse/front` : Angular SPA + Angular Material, consumes backend API
  Both apps run in Docker via `caisse/docker-compose.yml`.

## 1) Ports & URLs (must avoid conflicts with existing containers)
Existing ports already used on host: 8080, 8081, 9090, 5435
Chosen for this project:
- FRONT (Angular dev server) : http://localhost:9091  (container 4200 -> host 9091)
- BACK (Symfony API)         : http://localhost:8082  (container 80   -> host 8082)
- DB (MySQL)                 : host 3307 -> container 3306

## 2) Current runtime status
- Both URLs work.
- API is protected by JWT.
- Login works.
- XHR requests return HTTP 200.
- However the UI stays empty and loaders spin indefinitely.
  Most likely cause: API Platform Hydra response parsing or loading state never finalized.

## 3) Business domain (Association cashbox / contributions)
Actors (multi-account):
- Member: login, view profile, view statement & status, request loans.
- Treasurer/Admin: record contributions (entries), record cash-outs (exits), validate loans, manage parameters, dashboards.
  Admin can configure recurrence.

Core concepts:
- Cashbox global balance = SUM(entries) - SUM(exits)
- Balance also computed by event category, and per member (global + per category).
- Every movement must store `date_operation` (mandatory).

### Period and recurrence (IMPORTANT)
- Period is a normalized entity used for reporting.
- period_id for a movement is NOT derived from date_operation.
- period_id is inherited from the event/occurrence that generated the movement.

Ordinary meetings:
- Default recurrence: "one Sunday out of two" => WEEKLY recurrence with interval=2, BYDAY=SUNDAY.
- Must be configurable (weekly interval=1, monthly, etc.)
- "À jour" is computed per occurrence (given Sunday).

### Payments rules (IMPORTANT)
Ordinary occurrences:
- A member can pay in multiple movements.
- A single payment can automatically cover multiple unpaid past occurrences (debt catch-up), FIFO (oldest unpaid first).
- Must be traceable via an allocation table.

Exceptional events:
- A member can pay multiple times until reaching expected amount.
- Overpayment becomes reliquat/credit; keep it visible and included in balances.

Exceptional event closure + cash-out:
- Exceptional events can be closed (OUVERT/CLOTURE).
- Cash-out for exceptional event is intended for a beneficiary member.
- Cash-out can be funded by mixed sources: exceptional pool + ordinary pool.
- Must store breakdown lines (e.g. EXCEPTIONNEL 45000 + ORDINAIRE 15000) and ensure breakdown sum == total cash-out.

## 4) Enum vs parameter tables policy
- Use ENUM for stable internal states: MovementType ENTRY/EXIT, statuses (loan, occurrence, event), SourceCategory ORDINARY/EXCEPTIONAL.
- Use parameter tables for configurable sets: EventCategory, PeriodType (if desired), etc.

## 5) Data model (high-level)
- User + MemberProfile (linked) with roles ROLE_MEMBER, ROLE_TREASURER, ROLE_ADMIN
- Parameter tables: EventCategory(code,label,active), PeriodType(code,label,active)
- Period(type_id, date_start, date_end, code, status)
- EventSeries(recurrence config, amount_per_occurrence, category=ORDINARY)
- EventOccurrence(series_id, period_id, date_occurrence, status)
- ExceptionalEvent(period_id, category=EXCEPTIONAL, name, expected_amount_per_member, beneficiary_member_id, status)
- Movement(type, amount, date_operation, member_id, created_by, note, references ONE of occurrence|exceptional|loan)
- PaymentAllocation(payment_movement_id, occurrence_id, amount_allocated) for FIFO allocations
- CashOutSourceBreakdown(cashout_movement_id, source_category, amount_source)
- Loan(member_id, amount_requested, amount_approved, status) with movements for disbursement/repayment

## 6) Docker requirements
- Use docker-compose from root.
- Backend uses DATABASE_URL with host `caisse_db` (service name), not localhost.
- CORS must allow http://localhost:9091
- Angular environment apiBaseUrl must be http://localhost:8082

## 7) Frontend likely bug (UI empty with 200)
API Platform collections are Hydra by default:
- list endpoints return object with `hydra:member`.
  Front services must map `res['hydra:member']` to arrays.
  Also ensure loaders stop using RxJS `finalize()` and handle map errors.

## 8) Immediate goal for next session
- Fix Hydra parsing + loading finalize bug so UI renders.
- Then overhaul UI design using Angular Material theme + UI/UX Pro Max skill:
    - design system (colors, typography, spacing)
    - layout shell (sidebar/topbar)
    - dashboard cards, tables, forms UX improvements