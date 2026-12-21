# LGChem Management System — Scrum Methodology, Sprints & User Stories

This document defines the **Scrum framework**, **4-person team ownership**, **ceremonies**, **Definition of Done**, and **4-sprint backlog with user stories** for **LGChem Trading & Manufacturing — Management System**.

---

## 1. Scrum Team & 4-Person Ownership

| Member                     | Portals                    | Feature Branch                          |
| :------------------------- | :------------------------- | :-------------------------------------- |
| **Bryan Cuellar**          | Accounting (10) & Admin    | `feat/accounting-operational-divisions` |
| **John Wayne Landong**     | After-Sales (8) & Customer | `feat/after-sales-customer`             |
| **Terrence John Manlapaz** | Credit & Collection (9)    | `feat/credit-collection-portal`         |
| **Raymark Oronan**         | Sales (10 divisions)       | `feat/sales-portal`                     |

**Owned Folders (Zero Overlap):**

- **Bryan Cuellar:** `src/pages/accounting/`, `src/pages/admin/`
- **John Wayne Landong:** `src/pages/after-sales/`, `src/pages/customer/`, `src/pages/store/`
- **Terrence John Manlapaz:** `src/pages/credit-collection/`
- **Raymark Oronan:** `src/pages/sales/`

---

## 2. Scrum Ceremonies & Cadence (1-Week Sprints, 8 hrs/day)

| Ceremony            | Schedule        | Duration  | Focus                                           |
| :------------------ | :-------------- | :-------- | :---------------------------------------------- |
| **Sprint Planning** | Mon 8:30 AM     | 45 min    | Pick stories, confirm points, branch from `dev` |
| **Daily Standup**   | Mon–Fri 9:00 AM | 10–15 min | Done yesterday, doing today, blockers           |
| **Sprint Review**   | Fri 3:30 PM     | 30 min    | Live browser demo & stakeholder feedback        |
| **Retrospective**   | Fri 4:00 PM     | 20 min    | Wins, pain points, 1–2 process improvements     |

### Definition of Ready (DoR)

- Story follows _"As a [role], I want [capability], so that [value]"_ with acceptance criteria.
- Assigned to one portal owner with a feature branch (`feat/<portal-feature>`).
- Any shared schema/CSS changes are agreed upon before coding begins.

### Definition of Done (DoD)

- Built on a dedicated feature branch from `dev` (never pushed directly to `dev` or `main`).
- `npm run build` passes with **0 errors and 0 warnings**.
- Verified in browser: zero console errors, light & dark mode (`body.dark`), desktop & mobile (`<= 900px`).
- Uses semantic feedback colors (`--color-success*`, `--color-warning*`, `--color-info*`, `--color-danger*`).
- Reviewed and merged into `dev` cleanly via Pull Request.

---

## 3. Sprint Roadmap & User Stories

### Sprint 1 — Foundation, Auth, Admin & Specialized Accounting _(Completed)_

**Sprint Goal:** Establish the React + Vite SPA, role-based portals, Admin tools, Accounting sales reporting, and all 5 Specialized Accounting Functions.

| ID         | Summary                                         | Owner              | Pts | Status |
| :--------- | :---------------------------------------------- | :----------------- | :-: | :----- |
| **US-1.1** | Role-based auth & semantic feedback             | John Wayne Landong |  5  | Done   |
| **US-1.2** | Admin modules (Products, Accounts, ID, History) | John Wayne Landong |  8  | Done   |
| **US-1.3** | Accounting KPIs, pie charts & CSV/PDF export    | John Wayne Landong |  8  | Done   |
| **US-1.4** | 5 Specialized Accounting views + Auto-Sync      | John Wayne Landong | 13  | Done   |

---

### Sprint 2 — Parallel Department Portal Build _(Completed)_

**Sprint Goal:** Deliver tailored, schema-driven division workspaces across **Common Operational Accounting**, **Sales**, **Credit & Collection**, and **After-Sales + Customer/Store** in parallel.

#### Bryan Cuellar — Common Operational Accounting (`feat/accounting-operational-divisions`)

- **US-2.1 (AR & AP Tracking — 5 pts):**
  - _Story:_ As an **AR/AP clerk**, I want to track counterparty names, due dates, paid amounts, and aging buckets (`Current`, `30d`, `60d`, `90d+`), so that overdue receivables and payables are prioritized immediately.
  - _Acceptance Criteria:_ Custom `metadata` fields, auto-computed balance due and overdue pill, CSV & PDF export.
- **US-2.2 (General Ledger, Payroll & FP&A — 8 pts):**
  - _Story:_ As an **Accounting officer**, I want tailored views for General Ledger (debit/credit balance check), Payroll (gross, deductions, net pay), and FP&A (forecast vs. actual), so that all 5 operational divisions have accurate workflows.
  - _Acceptance Criteria:_ All 5 `/accounting/operational-divisions/*` routes render tailored KPIs, computed badges, and semantic status pills.

#### John Wayne Landong — After-Sales & Customer / Storefront (`feat/after-sales-customer`)

- **US-2.3 (After-Sales Support, Warranty & Refilling — 8 pts):**
  - _Story:_ As an **After-Sales coordinator**, I want tailored views for Help Desk, Onboarding, Returns/Exchanges, Installation, Repairs/Refilling, and Warranties with SLA due dates and priority, so that service requests are resolved on time.
  - _Acceptance Criteria:_ Open tickets, SLA overdue count, and resolution rate KPIs; semantic priority/status pills; CSV/PDF export across all 8 `/after-sales/*` divisions.
- **US-2.4 (Customer Portal & Storefront Checkout Sync — 5 pts):**
  - _Story:_ As an **LGChem customer**, I want to track my storefront orders, warranty status, and service/refilling requests in my Customer Portal, so that I have full visibility after purchase.
  - _Acceptance Criteria:_ Orders placed in `/store` appear cleanly in `/customer` with status tracking and linkable reference numbers for After-Sales.

#### Terrence John Manlapaz — Credit & Collection Portal (`feat/credit-collection-portal`)

- **US-2.5 (Business Credit Assessment — 8 pts):**
  - _Story:_ As a **Credit analyst**, I want to track client credit limits, credit terms (Installment, Revolving, Trade, Secured/Unsecured), utilization %, and risk rating, so that LGChem avoids bad-debt exposure.
  - _Acceptance Criteria:_ Credit limit vs. utilized KPIs, utilization % pill (`>85%` amber, `>100%` red), full CRUD + PDF/CSV export.
- **US-2.6 (Collection Stages & Aging Follow-Up — 5 pts):**
  - _Story:_ As a **Collections officer**, I want tailored workflows for Pre-Due, Soft, Hard/Late-Stage, and Legal/Agency Collections with days past due and last follow-up date, so that overdue accounts are escalated systematically.
  - _Acceptance Criteria:_ Auto-sync overdue invoices from Accounting AR; automatic `Days Past Due` badge; semantic status updates (`Pending`, `Follow-Up Sent`, `Partial Paid`, `Collected`, `Overdue`).

#### Raymark Oronan — Sales Portal (`feat/sales-portal`)

- **US-2.7 (Sales Pipeline & Lead Management — 8 pts):**
  - _Story:_ As a **Sales representative**, I want tailored views for Lead Generation (SDR/BDR), Opportunity Closing (AE), and Account Management with deal stage, close date, and win probability, so that I can manage my pipeline cleanly.
  - _Acceptance Criteria:_ Pipeline value KPI, weighted forecast KPI, semantic stage pills (`Lead`, `Quoted`, `Approved`, `Closed Won`, `Closed Lost`), and CSV/PDF export.
- **US-2.8 (Channel, Enterprise & RevOps Views — 5 pts):**
  - _Story:_ As a **Sales manager**, I want dedicated views for Inside/Outside Sales, Enterprise Accounts, Channel Partners, and RevOps, so that I can compare channel performance and quota attainment.
  - _Acceptance Criteria:_ All 10 `/sales/*` division routes use a schema-driven `SalesDivisionPage` with auto-sync from the Products catalog.

---

### Sprint 3 — Staff Presentation Revisions, PHP / Laravel Backend & Live API Integration _(Current Sprint)_

**Sprint Goal:** Incorporate the staff presentation revisions across all portals (quotation format, editable unit prices, Direct vs. Scheduled payment prompt, total amount behavior, cross-department action notifications, expandable activity logs, and removing hard delete buttons), then complete the **PHP / Laravel REST API** (`backend/`) backed by **MySQL 8.0**, **Laravel Sanctum + Email MFA**, **Laravel `Storage`**, and live `VITE_API_BASE_URL` integration.

#### Phase 3A — Staff Presentation Revisions (Pre-Backend / Parallel Frontend Polish)

| ID          | Revision Item                                                                                                                                           | Owner      | Scope / Files                                                                                                             |
| :---------- | :------------------------------------------------------------------------------------------------------------------------------------------------------ | :--------- | :------------------------------------------------------------------------------------------------------------------------ |
| **REV-3.1** | Quotation PDF format fix (**Service Inclusion** block, **Quotation Days Validity**, **Signatory Name & Position**, and staff **Warranty terms** adjustment) | Raymark    | `src/utils/sales-quotation-pdf.js`, `sales-division-page.jsx`                                                             |
| **REV-3.2** | **Edit Unit Price** directly on Sales quotation line items + auto-calculated **Total Amount**                                                           | Raymark    | `src/pages/sales/sales-division-page.jsx`                                                                                 |
| **REV-3.3** | **Payment Type Prompt** in Sales (**Direct Payment** vs. **Scheduled Payment**)                                                                         | Raymark    | `src/pages/sales/sales-division-page.jsx`                                                                                 |
| **REV-3.4** | **Cross-Department Notifications** (live action popups + Topbar notification bell per department)                                                       | John Wayne | `src/services/activity-log-service.js`, `src/components/layout/topbar.jsx`                                                |
| **REV-3.5** | **Expandable Activity Logs** (expand rows in `*/activity-history` for full diff, refs, and details)                                                     | John Wayne | `src/pages/shared/activity-history-view.jsx`, `activity-history.css`                                                      |
| **REV-3.6** | **Remove Hard Delete Buttons** across all portals (replace with `Cancel` / `Void` / `Close`)                                                            | All (4)    | After-Sales & Sales _(Done)_; Accounting (`operational`, `specialized`) & Credit (`business-credit`, `collection-stages`) |
| **REV-3.7** | **Accounting AR Total, Withholding Tax & Invoice PDF Updates** (auto-computed totals + Freight `Land`/`Sea Freight`/`Air Freight` breakdown, Withholding Tax `1%` / `2%` / `2% + 5% Gov` on `Total / 1.12` → `netCollectible`, and Sales Invoice PDF note *"This is a computer-generated invoice; no signature is required."*) | Bryan      | `src/pages/accounting/operational-accounting-page.jsx`, `src/utils/accounting-invoice-pdf.js` |
| **REV-3.8** | **Physical Order Delivery Controls & Draft DR PDF in Sales** (`Order Placed` → `Processing` → `Delivered`, Draft DR PDF, Freight `freightType`/`freightAmount`, sync `CUSTOMER_ORDERS` & AR `Pending Review → Posted` + delivery-based `dueDate`, deduct stock, lock on mixed orders) | Raymark | `src/pages/sales/sales-division-page.jsx`, `src/services/sales-handoff-service.js` |
| **REV-3.9** | **After-Sales Completion Sync** (stamp `deliveredAt` & shared DR fields for warranty clock & sync `fulfillmentStatus` to Sales on `Completed`)          | John Wayne | `src/pages/after-sales/after-sales-division-page.jsx`                                                                     |
| **REV-3.10** | **DR-Driven AR/Collection Trigger & `netCollectible` Alignment** (keep AR `Pending Review` with blank `dueDate` at Approval for 50% DP; on `Delivered`, flip `Pending Review → Posted` while leaving `Partial Paid`/`Reconciled` untouched, set delivery-based `dueDate`, pull into Credit & start DPD aging only after DR; display `Pending Delivery` pre-delivery; sync `netCollectible` across AR, Credit & Customer) | Terrence, Bryan, Raymark & John Wayne | `credit-collection-sync.js`, `sales-handoff-service.js`, `customer-orders-service.js`, `operational-accounting-page.jsx` |

#### Verified Lifecycle Control Audit (Before / At / After Delivery)

| Stage               | Transition & Target Portal                                                                | Current Codebase Status                                                                                                                                          | Action Needed                                                                                                               |
| :------------------ | :---------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- |
| **Before Delivery** | Customer Checkout / Quick Order → Sales (`Order Placed` / `Pending Price Approval`)       | **Wired** (`customer-orders-service.js`, `sales-division-page.jsx`)                                                                                              | None                                                                                                                        |
| **Before Delivery** | Sales Quote (`Quoted` → `Emailed` → `Approved` → `Cancelled`) → AR / After-Sales / Credit | **Wired** (`sales-handoff-service.js`)                                                                                                                           | Add editable unit price, Direct vs. Scheduled prompt, PDF Service Inclusion & Validity (`REV-3.1`–`3.3`)                    |
| **At Delivery**     | Physical Goods (`Order Placed` → `Processing` → `Delivered`) in **Sales**                 | **Missing UI & Sync** (`sales-division-page.jsx` only reads `Delivered` to lock Cancel; no action button or stock deduction yet)                                 | Build **Mark Processing / Mark Delivered** button + `CUSTOMER_ORDERS` sync + stock deduction + Mixed-Order lock (`REV-3.8`) |
| **At Delivery**     | Refill / Install (`Open` → `Scheduled` → `In Progress` → `Completed`) in **After-Sales**  | **Partially Wired** (`after-sales-division-page.jsx` flips `CUSTOMER_ORDERS` to `Delivered`, but does not stamp `deliveredAt` or sync Sales `fulfillmentStatus`) | Add `deliveredAt` timestamp + Sales `fulfillmentStatus` sync (`REV-3.9`)                                                    |
| **After Delivery**  | Customer Submit Payment Ref → **Accounting AR**                                           | **Wired** (`customer-orders-service.js`)                                                                                                                         | None                                                                                                                        |
| **After Delivery**  | Accounting AR (`Paid` / `Partial Paid` / `Void` with reason) → **Customer & Credit**      | **Wired** (`ar-reconciliation-sync.js`)                                                                                                                          | Remove remaining hard Delete buttons in Accounting (`REV-3.6`)                                                              |
| **After Delivery**  | Credit & Collection Aging + Write-Back (`Partial Paid` / `Collected`) → **Accounting AR** | **Wired** (`credit-collection-sync.js`)                                                                                                                          | Remove remaining hard Delete buttons in Credit (`REV-3.6`)                                                                  |
| **All Stages**      | Append-Only Audit Log & Cross-Department Notifications                                    | **Partially Wired** (`*/activity-history` live; rows not expandable yet, no Topbar notification bell/popup)                                                      | Add expandable log rows (`REV-3.5`) & cross-department action notifications (`REV-3.4`)                                     |

#### Phase 3B — PHP / Laravel Backend, MySQL 8.0 & Live API Integration

| ID         | Summary                                                                                           | Owner      | Pts |
| :--------- | :------------------------------------------------------------------------------------------------ | :--------- | :-: |
| **US-3.1** | Sanctum auth, 6-role RBAC middleware, Email MFA & Admin Accounts/History (`01`–`03`)              | Bryan      | 13  |
| **US-3.2** | Operational CRUD: Announcements, Attendance, Calendar, ID & Credit Aging (`04`, `05`, `06`, `08`) | Terrence   |  8  |
| **US-3.3** | Department Records (`metadata` JSON cast), Products CRUD & Seeds (`09`, `10`)                     | Raymark    |  8  |
| **US-3.4** | Laravel `Storage`, Customer Orders, `GET /api/history` & `src/services/` audit (`07`, `11`, `12`) | John Wayne |  8  |
| **US-3.5** | Connect React SPA (`VITE_API_BASE_URL`) & E2E API QA                                              | All (4)    |  5  |
| **US-3.6** | **Sales-Issued Voucher / Quote Codes** (`13_vouchers.sql`, Sales UI & Checkout redemption)        | Raymark & John Wayne |  8  |

- **US-3.1 Acceptance Criteria:** Schemas `01_user_accounts.sql`–`03_login_logout_history.sql` deployed in MySQL 8.0; passwords hashed via Bcrypt/Argon2, Sanctum token/session auth active, 6-role RBAC middleware enforced, and Laravel Mail sends/verifies email MFA codes (`routes/api/auth.php`).
- **US-3.2 Acceptance Criteria:** `/api/announcements`, `/api/attendance` (including `PATCH /timeout`), `/api/calendar`, and `/api/id-register` endpoints match `docs/technical/api-contract.md` (`routes/api/operations.php`), plus scheduled `credit:sync-aging` job.
- **US-3.3 Acceptance Criteria:** `DepartmentRecord` Eloquent model (`metadata` cast as `array`) and `/api/departments/{portalKey}/records` + `/api/products` CRUD match `docs/technical/api-contract.md` (`routes/api/departments.php`), with realistic seed SQL under `database/seeds/`.
- **US-3.4 Acceptance Criteria:** Documents, Announcement attachments, Product images, and ID photos upload/download through Laravel `Storage` (`routes/api/storage.php`), both `11_*` schemas (`11_customer_orders.sql` and `11_activity_logs.sql`, append-only `GET /api/history`) are wired, and `src/services/` matches `docs/technical/api-contract.md`.
- **US-3.5 Acceptance Criteria:** CORS configured for `http://localhost:5173`, `.env.local` points to `http://localhost:8000`, and all operational portals show `REST API Connected` (green).
- **US-3.6 Acceptance Criteria:**
  - **Raymark (`US-3.6a` & `US-3.6b`):** Deploy `13_vouchers.sql` (`vouchers` & `voucher_redemptions`), expose `GET/POST /api/vouchers`, `PATCH /api/vouchers/:id/deactivate`, and `POST /api/vouchers/validate` under `routes/api/departments.php` (`role:sales,admin` for management; server-side discount math only), and add a Sales/Admin **Vouchers** view/modal (issue, copy code, deactivate — no hard delete).
  - **John Wayne (`US-3.6c`):** Replace self-service `Use agreed price / discount` inputs on `/store` checkout and `/customer` Quick Order with a compact **`Voucher / Quote Code` + `Apply`** control, re-validate and redeem vouchers atomically on order submission (`SELECT ... FOR UPDATE`), and log `VOUCHER_CREATED`, `VOUCHER_REDEEMED`, and `VOUCHER_DEACTIVATED` to `activity_logs`.
  - **Edge-Case QA:** Verify expired code, double redemption race condition, wrong customer email lock, deactivated code, minimum order not met, discount exceeding subtotal clamping, and non-Sales/Admin `403` role guard.

---

### Sprint 4 — QA, UAT, Polish & Production Release

**Sprint Goal:** Complete end-to-end testing, security/RBAC audit, responsive & accessibility verification, and deploy `dev` → `main`.

| ID         | Summary                                           | Owner              | Pts |
| :--------- | :------------------------------------------------ | :----------------- | :-: |
| **US-4.1** | Full 6-role RBAC & cross-portal E2E QA            | John Wayne Landong |  8  |
| **US-4.2** | Mobile (`<= 900px`) & dark-mode audit             | Terrence & Raymark |  5  |
| **US-4.3** | Final build, docs update & `dev` → `main` release | Bryan Cuellar      |  5  |

---

## 4. Velocity & Git Workflow Summary

```mermaid
flowchart LR
    D["dev branch (Integration)"] --> F1["feat/accounting-operational-divisions"]
    D --> F2["feat/sales-portal"]
    D --> F3["feat/credit-collection-portal"]
    D --> F4["feat/after-sales-customer"]
    F1 -->|"PR + Review"| D
    F2 -->|"PR + Review"| D
    F3 -->|"PR + Review"| D
    F4 -->|"PR + Review"| D
    D -->|"End-of-Sprint Milestone"| M["main branch (Production)"]
```

- **Workday & Capacity:** 8 hours/day × 5 days = **40 hrs/dev/week** (**160 total team hours/sprint**, ~135 effective dev/QA hours after ceremonies and reviews).
- **Target Velocity:** ~50–55 story points per 1-week sprint (~13 pts/dev, where 1 pt ≈ 2.5–3 focused hours).

### Conflict-Free Push & Sync Workflow

1. **Always branch from the latest `dev`:**

   ```bash
   git checkout dev
   git pull origin dev
   git checkout -b feat/<your-portal-feature>
   ```

2. **Stay inside your assigned files:**
   - **Frontend (Sprint 2):** Keep new code inside your own portal folder (`src/pages/<portal>/`), config (`src/config/<portal>-config.js`), and stylesheet (`src/styles/pages/<portal>.css`). Do not modify shared files (`portal-config.js`, `department-records-service.js`, `department-modules.css`, `variables.css`) without coordinating in Daily Standup first.
   - **Laravel Backend (Sprint 3):** Split `backend/` ownership across 4 modular route files (`routes/api/auth.php`, `routes/api/operations.php`, `routes/api/departments.php`, `routes/api/storage.php`) so nobody edits `routes/api.php` directly — Bryan owns `auth.php` (`01`–`03`), Terrence owns `operations.php` (`04`, `05`, `06`, `08`), Raymark owns `departments.php` (`09`, `10` + `database/seeds/`), and John Wayne owns `storage.php` (`07` + media storage).

3. **Pull `dev` into your feature branch before every push (daily & pre-PR):**

   ```bash
   git fetch origin
   git merge origin/dev
   npm run build
   ```

   If a conflict occurs, resolve it locally on your feature branch and re-run `npm run build` before pushing.

4. **Push only your feature branch — never push directly to `dev` or `main`:**

   ```bash
   git push -u origin feat/<your-portal-feature>
   ```

   Open a Pull Request into `dev` for review; once merged, all teammates pull `origin/dev` at the start of the next workday.

5. **Promote `dev` → `main` at the end of each completed sprint:**
   - After Sprint Review and a passing `npm run build` on `dev`, merge `dev` into `main` as a verified sprint milestone so `main` always stays deployable and up to date.
   - Enable a GitHub **branch protection rule on `main`** (require Pull Requests and disable direct pushes/web uploads) to protect verified sprint releases.

### PR Review Workflow

Before approving and merging any Pull Request into `dev`, the reviewer follows these steps:

1. **Inspect GitHub Diff (`Files changed`):**
   - Confirm changes stay within the author's assigned portal/files and follow lowercase `kebab-case` naming and `@/` import conventions.
   - Flag any uncoordinated edits to shared files (`portal-config.js`, `department-records-service.js`, `src/styles/`).
2. **Pull & Test Locally:**

   ```bash
   git fetch origin
   git checkout <author-branch>
   npm run build
   npm run dev
   ```

   - Verify `npm run build` passes with **0 errors and 0 warnings**.
   - Check the affected routes in the browser for **0 console errors**, working CSV/PDF exports, Light & Dark mode (`body.dark`), and mobile layout (`<= 900px`).

3. **Submit Review & Merge:**
   - **Approve** if the build and browser checks pass; leave non-blocking comments for minor polish or employee-validation items.
   - **Request Changes** if the build fails, routes throw console errors, or shared files break other portals.
   - Switch back to your own branch after testing (`git checkout <your-branch>`), and once the PR is merged, sync with `git pull origin dev`.

### Per-Sprint Push, Pull & Merge Order

| Sprint       | Step              | Who                           | Action                                                              |
| :----------- | :---------------- | :---------------------------- | :------------------------------------------------------------------ |
| **Sprint 1** | 1. Core & Reports | John Wayne                    | Merged `feat/accounting-dashboard-reports` _(Done)_                 |
| **Sprint 1** | 2. Specialized    | John Wayne                    | Merged `feat/accounting-specialized-functions` _(Done)_             |
| **Sprint 1** | 3. Milestone      | John Wayne                    | Merged `dev` → `main` _(Sprint 1 Release — Done)_                   |
| **Sprint 1** | 4. Baseline Sync  | Bryan, Terrence, Raymark      | Pull `origin/dev` to sync Sprint 1 baseline                         |
| **Sprint 2** | 1. Start          | All (4)                       | Pull `origin/dev`; branch `feat/<portal>`                           |
| **Sprint 2** | 2. Daily          | All (4)                       | Push only to own feature branch                                     |
| **Sprint 2** | 3. Merge 1        | Bryan                         | Merged `feat/accounting-operational-divisions` _(Done)_             |
| **Sprint 2** | 4. Sync & Merge 2 | John Wayne                    | Merged `feat/after-sales-customer` _(Done)_                         |
| **Sprint 2** | 5. Sync & Merge 3 | Terrence                      | Merged `feat/credit-collection-portal` _(Done)_                     |
| **Sprint 2** | 6. Sync & Merge 4 | Raymark                       | Merged `feat/sales-portal` _(Done)_                                 |
| **Sprint 2** | 7. Responsive Fix | Terrence                      | Merged `fix/responsive-layout` _(Done)_                             |
| **Sprint 2** | 8. Milestone      | John Wayne                    | Merged `dev` → `main` (`PR #34`, Sprint 2 Release — Done)           |
| **Sprint 3** | 1. Scaffold       | Team                          | Merged `chore/backend-scaffold` _(Done)_                            |
| **Sprint 3** | 2. Demo Revisions | All (4)                       | Implement Phase 3A presentation revisions (`REV-3.1`–`3.10`) → `dev` |
| **Sprint 3** | 3. Backend APIs   | All (4)                       | Parallel backend PRs (4 branches) → `dev`                           |
| **Sprint 3** | 4. API QA         | All (4)                       | Pull `origin/dev`, test live `VITE_API_BASE_URL`                    |
| **Sprint 3** | 5. Milestone      | Bryan                         | Verify build & API on `dev`; merge `dev` → `main`                   |
| **Sprint 4** | 1. QA Fixes       | John Wayne, Terrence, Raymark | Pull `origin/dev`, push `fix/*` branches, PR → `dev`                |
| **Sprint 4** | 2. Final Release  | Bryan                         | Verify build on `dev`; merge `dev` → `main`                         |
