# SOFTWARE REQUIREMENTS SPECIFICATION

## LGChem Trading & Manufacturing — Management System

| Field | Details |
| :--- | :--- |
| **Authors:** | Bryan T. Cuellar |
| | John Wayne S. Landong |
| | Terrence John B. Manlapaz |
| | Raymark L. Oronan |
| **Affiliation:** | LGChem Trading & Manufacturing |
| **Address:** | Alabang Corporate Center, Muntinlupa City |
| **Date:** | December 21, 2026 |
| **Document Version:** | 1.1 |

### Revision History

| Version | Date | Summary |
| :--- | :--- | :--- |
| `1.0` | December 21, 2026 | Sprint 2 baseline merged into `main` (`PR #34`) |
| `1.1` | December 21, 2026 | Staff presentation revisions (`REV-3.1`–`REV-3.10`), Sales-Issued Voucher guardrail (`US-3.6`, `13_vouchers.sql`), DR-driven AR/Credit trigger & `netCollectible`, `FR-ADMIN-04` (expandable logs & notifications), and expanded `BR-05` no-delete rule (`PR #35`) |

---

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification (SRS) defines the confirmed functional, interface, performance, design, and non-functional requirements for the **LGChem Trading & Manufacturing — Management System** prior to Sprint 3 backend completion and stakeholder sign-off.

It serves as a shared contract and reference for:

- **Developers** building the React + Vite frontend and PHP/Laravel + MySQL backend.
- **QA/Testers** deriving test plans and acceptance criteria.
- **Project Managers & Stakeholders** tracking scope, schedule, and release readiness.
- **Maintenance & Support Staff** understanding expected system behavior.

### 1.2 Scope

#### In Scope

- Public Company Website (`/`) and Fire Safety Storefront (`/store`)
- Customer Self-Service Portal (`/customer`) and separated Customer Auth (`/customer/login`, `/customer/register`)
- Five Internal Department Portals: Admin (`/admin`), Accounting (`/accounting`), Sales (`/sales`), After-Sales (`/after-sales`), and Credit & Collection (`/credit-collection`)
- Shared Workspace Tools (Announcements, Attendance, Documents, Calendar, Profile)
- PHP 8.2+ / Laravel REST API & MySQL 8.0 Backend (`backend/`, `database/schemas/`)

#### Explicitly Out of Scope (Current Release)

- Online payment gateway integration (e.g., PayMongo/Stripe) — manual payment reference verification only.
- Online self-service quotation generation in the Customer Portal — quotations are strictly Sales-driven for offline, bulk, or negotiated inquiries (customers only view matched Sales quotes read-only).
- Consolidated legacy divisions already retired in `dev`: 10 SaaS-style Sales sub-divisions (unified into `Quotations & Sales Orders`), 8 After-Sales divisions (consolidated into 4), and Storefront Flash Deals & Promotions.

#### Value Provided

Replaces fragmented manual spreadsheets, Word/Viber quotation tracking, and verbal endorsements with a unified, role-based web platform that automates cross-department handoffs from customer checkout or Sales quotation approval through invoicing, credit collection, and after-sales servicing.

### 1.3 Overview

The LGChem Management System is a unified web application consisting of a **React 19 + Vite 6 Single-Page Application (SPA)** connected to a **PHP 8.2+ / Laravel REST API** and **MySQL 8.0** database. It connects external customers (browsing, ordering, submitting payment references, and tracking warranties/service requests) with internal departments (Sales, Accounting, After-Sales, Credit & Collection, and Admin) under a single 6-role RBAC model.

---

## 2. General Description

### 2.1 Product Functions & Benefits

- **Public & Storefront (`/`, `/store`):** Showcases 2026 company info, hotlines, and active fire-safety products/services with search, category filters, wishlist, and guided checkout (`COD`, `Bank Transfer`, `GCash`, `Check`, `Net 30`, `50/50 2-Gives`).
- **Customer Self-Service (`/customer`):** Enables customers to track active/past orders, warranties, and After-Sales progress; place Quick Orders/Refills; submit payment references; request service or cancellations; view read-only matched Sales quotations (`My Quotations`); and export CSV/PDF receipts.
- **Internal Department Portals:** Provides tailored division workspaces with KPIs, aging/SLA/revision tracking, automated cross-portal handoffs, live cross-tab auto-refresh (`storage` + `focus`), and CSV/PDF reporting.
- **Shared Workspace & Admin:** Centralizes user accounts & RBAC, product catalog, employee ID register, announcements, login/logout audit history, attendance, calendar, documents, and profile management.

### 2.2 User Community, Characteristics & Access Matrix

Users range from first-time public visitors and returning retail/corporate buyers to specialized internal staff (Sales, Accounting, After-Sales, Credit & Collection) and System Administrators.

| Role | Portal Access | Core Responsibilities | Restrictions |
| :--- | :--- | :--- | :--- |
| **Visitor (Unauthenticated)** | `/`, `/store` (browse), `/login`, `/customer/login`, `/customer/register` | View company info & product catalog | Cannot checkout or access portals |
| **Customer (`customer`)** | `/store` (checkout), `/customer` | Place orders/refills, submit payment refs, request service/cancellations, view matched Sales quotes, download receipts | Own records only; cannot change internal statuses or mark invoices Paid |
| **Sales (`sales`)** | `/sales/*` | Manage unified `Quotations & Sales Orders` (`Quoted` to `Emailed` to `Approved` to `Cancelled`), PO payment terms, official/stamped Quote PDFs, physical order delivery | Sales portal only |
| **Accounting (`accounting`)** | `/accounting/*` | Manage 5 Operational Divisions (AR, AP, GL, Payroll, FP&A) and 5 Specialized Functions; verify payments; reconcile/void AR invoices | Accounting portal only; `Void` requires mandatory reason |
| **After-Sales (`aftersales`)** | `/after-sales/*` | Manage 4 consolidated divisions (`Help Desk & Inquiries`, `Refilling, Repairs & Maintenance`, `Installation & Training`, `Warranties, Returns & Replacements`), SLAs, completions | After-Sales portal only |
| **Credit & Collection (`credit`)** | `/credit-collection/*` | Manage 3 Business Credit views and 4 Collection Stages (`Pre-Due`, `Soft`, `Hard`, `Third-Party/Legal`), payment plans, DPD aging, payment write-backs | Credit & Collection portal only; `Void` entries are read-only |
| **Administrator (`admin`)** | All 5 internal portals | User accounts/RBAC, product catalog, ID register, announcements, audit logs, delivery/status overrides | Full internal access |

---

## 3. Functional Requirements

**Priority Legend:** `Must-Have` (Required for Launch) | `Should-Have` (Important, Phase 1B) | `Defer` (Post-Release)

### 3.1 Authentication & Access Control (`FR-AUTH`)

| ID | Requirement | Role(s) | Priority | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FR-AUTH-01` | Users shall log in via separated Customer (`/customer/login`, `/customer/register`) and Internal Staff (`/login`) portals and route to their assigned destination. | All | Must-Have | Partially Wired (Sanctum `register`/`login`/`logout` live in backend; SPA wiring in Sprint 3) |
| `FR-AUTH-02` | System shall enforce 6-role RBAC route and API protection (`auth:sanctum` + role middleware) across all internal portals and `/api/*` endpoints. | All | Must-Have | Partially Wired (Frontend `RequireRole` active; backend middleware pending Sprint 3) |
| `FR-AUTH-03` | Internal staff and Admin roles shall complete Email OTP MFA (`POST /api/auth/verify-otp` via Laravel Mail) on login; Customer accounts bypass MFA. | Staff, Admin | Must-Have | Planned (Sprint 3) |
| `FR-AUTH-04` | System shall log login/logout audit events (`login_logout_history`) viewable by Admin. | Admin | Must-Have | Partially Wired |

### 3.2 Public Website & Storefront (`FR-STORE`)

| ID | Requirement | Role(s) | Priority | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FR-STORE-01` | Visitors shall browse LGChem company profile (`/`) and active fire-safety products/services (`/store`) with search, category grid, and product details/qty popup. | Visitor, Customer | Must-Have | Partially Wired (`store-catalog.js` adapter ready for `/api/products`) |
| `FR-STORE-02` | Customers shall manage a cart, save wishlist items, and complete guided checkout (auto-filled/saved-back profile details, Fulfillment + `COD`, `Bank Transfer`, `GCash`, `Check`, `Net 30`, `50/50 2-Gives`). Negotiated rates are redeemed via a single optional **`Voucher / Quote Code`** input validated server-side (`POST /api/vouchers/validate`), replacing self-service price/percentage overrides in Sprint 3. | Customer | Must-Have | Planned Replacement in Sprint 3 (`US-3.6`; B2B restriction for `Net 30` / `50/50 2-Gives` in Sprint 3) |
| `FR-STORE-03` | System shall display a branded 404 recovery screen and cached offline contact fallback (Service Worker + offline banner) when routes fail or network drops. | All | Must-Have | UI Done |

### 3.3 Customer Portal (`FR-CUST`)

| ID | Requirement | Role(s) | Priority | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FR-CUST-01` | Customers shall track active/past orders, live After-Sales ticket progress, 1–5y warranties, and download CSV/PDF receipts and statements. | Customer | Must-Have | Partially Wired |
| `FR-CUST-02` | Customers shall place Quick Orders/Refills, submit payment references on unpaid non-COD orders, and submit service/cancel requests (with stacked lower-left notices). | Customer | Must-Have | Partially Wired |
| `FR-CUST-03` | Registered B2B customers matched by `customerEmail` / `customerKey` shall view their Sales quotations read-only under `My Quotations` and download Official Quotation PDFs. | Customer | Must-Have | Partially Wired |

### 3.4 Sales Portal (`FR-SALES`)

| ID | Requirement | Role(s) | Priority | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FR-SALES-01` | Sales staff shall manage `All Transactions` (`/sales/all`), `Quotations & Direct Sales` (`/sales/quotations`), and `Online & Portal Orders` (`/sales/store-sales`) using the 2026 Brand New & Refilling Pricelist + `/api/products`, sequential `Q-YYYY-###` IDs, editable line-item unit prices, auto-calculated total amounts (removing ambiguous manual total overrides when line items exist), upfront PHP discounts, price locking, and `rev.N` revisions. | Sales, Admin | Must-Have | Partially Wired (Editable unit price & total behavior in Sprint 3) |
| `FR-SALES-02` | Sales shall transition quotations across `Quoted` to `Emailed` (Viber/Email modal) to `Approved` (mandatory Payment Type prompt selecting **Direct Payment** vs. **Scheduled Payment** and PO Payment Terms) to `Cancelled` (mandatory reason, blocked once `Delivered`/`Completed`), issue/copy/deactivate **Voucher / Quote Codes** for negotiated rates (logged to `Activity Log`, no hard delete), and mark physical-only orders `Delivered`. | Sales, Admin | Must-Have | Partially Wired (Direct vs. Scheduled prompt & Vouchers UI in Sprint 3) |
| `FR-SALES-03` | Sales shall export filtered CSVs, Landscape Summary PDFs, Official LGChem Quotation PDFs (with dynamic Brand New/Refilling headings, **Service Inclusion**, **Quotation Days Validity**, **Signatory Name & Position**, Freight breakdown, and Warranty Matrix), blue `EMAILED` PDFs, and dual `EMAILED + SERVED` stamped PDFs, plus Draft Delivery Receipt (DR) PDFs. | Sales, Admin | Must-Have | UI Done (Service Inclusion, Validity, Signatory & Draft DR in Sprint 3) |
| `FR-SALES-04` | Approving or cancelling a quotation shall trigger `handoffApprovedSalesDeal` / `cancelApprovedSalesDeal` across Accounting AR, After-Sales, Credit & Collection, and Customer Portal. | Sales, Admin | Must-Have | Partially Wired (Client-side; atomic Laravel transaction in Sprint 3) |

### 3.5 Accounting Portal (`FR-ACC`)

| ID | Requirement | Role(s) | Priority | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FR-ACC-01` | Accounting shall manage all 5 Common Operational Divisions: Accounts Receivable (`INV-YYYY-XXXX` with auto-aging `Current`/`30d`/`60d`/`90d+`), Accounts Payable (`APV-YYYY-XXXX`), General Ledger (DR/CR + Trial Balance), Payroll (Gross/Deductions/Net), and FP&A (Forecast vs. Actual variance). | Accounting, Admin | Must-Have | Partially Wired (AR sync live; other 4 UIs mocked) |
| `FR-ACC-02` | Accounting shall manage all 5 Specialized Accounting Functions (Cost, Financial, Internal Audit & Controls, Managerial, Tax Accounting) with auto-sync to the Accounting dashboard. | Accounting, Admin | Must-Have | UI Done (Mocked) |
| `FR-ACC-03` | Accounting AR shall reconcile or void invoices (with mandatory `Void` reason) via `ar-reconciliation-sync.js`, syncing `Paid`/`Partial Paid`/`Void` to `/customer` and Credit & Collection, and accepting payment write-backs from Credit. | Accounting, Admin | Must-Have | Partially Wired |
| `FR-ACC-04` | Accounting shall export bulk filtered CSVs (UTF-8 BOM), bulk Landscape PDFs, single-row 1-page CSV/PDF vouchers, and Official LGChem Sales Invoice PDFs for Accounts Receivable rows (including Freight `Land`/`Sea Freight`/`Air Freight` breakdown, Withholding Tax `1%`/`2%`/`2% + 5% Gov` computed on `Total / 1.12` → `netCollectible`, and the computer-generated no-signature-required notice). | Accounting, Admin | Must-Have | UI Done (Withholding Tax, Freight & notice in Sprint 3) |

### 3.6 After-Sales Portal (`FR-AS`)

| ID | Requirement | Role(s) | Priority | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FR-AS-01` | After-Sales shall manage 4 consolidated divisions across 2 groups: `Help Desk & Inquiries`, `Refilling, Repairs & Maintenance`, `Installation & Training`, and `Warranties, Returns & Replacements` (with backward-compatible legacy route/division aliases). | After-Sales, Admin | Must-Have | Partially Wired |
| `FR-AS-02` | After-Sales shall track SLA due dates, priority (`Low`/`Medium`/`High`/`Urgent`), technician assignment, ticket lifecycles (`Open` to `Scheduled` to `In Progress` to `Completed`/`Cancelled`/`Closed`), and auto-complete linked `/customer` refill/install orders to `Delivered` upon `Completed`. | After-Sales, Admin | Must-Have | Partially Wired |
| `FR-AS-03` | After-Sales shall export division CSV and PDF reports. | After-Sales, Admin | Must-Have | UI Done |

### 3.7 Credit & Collection Portal (`FR-CC`)

| ID | Requirement | Role(s) | Priority | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FR-CC-01` | Credit & Collection shall manage 3 consolidated Business Credit views (`Installment & Term 50/50 2-Gives`, `Revolving & Open`, `Trade & Commercial`, with legacy redirects for retired views) with credit limits, utilization %, and risk ratings. | Credit, Admin | Must-Have | UI Done (Mocked) |
| `FR-CC-02` | Credit & Collection shall manage 4 Collection Stages (`Preventive & Pre-Due` DPD <= 0, `Soft & Early` 1–30 DPD, `Hard & Late` 31–90 DPD, `Third-Party & Legal` 90+ DPD) with 7 payment plans, auto-aging, manual stage lock/reset, and read-only `Void` status. | Credit, Admin | Must-Have | Partially Wired |
| `FR-CC-03` | Credit & Collection shall run duplicate-safe two-way sync with Accounting AR (`SYNC-AR-*`), writing back `Partial Paid` / `Collected` payments to AR and reflecting AR `Void` / `Reconciled` updates, plus exporting CSV/PDF reports. | Credit, Admin | Must-Have | Partially Wired (Scheduled `credit:sync-aging` job in Sprint 3) |

### 3.8 Admin & Shared Workspace (`FR-ADMIN`)

| ID | Requirement | Role(s) | Priority | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FR-ADMIN-01` | Admin shall manage user accounts in two separated tabs (**Internal Staff** vs. **Customer Accounts**), registration approvals (`Pending` to `Active` to `Deactivated`), role assignments, Admin-triggered password resets, and login/logout audit history (`/admin/user-accounts`, `/admin/login-history`). | Admin | Must-Have | Partially Wired |
| `FR-ADMIN-02` | Admin shall manage the central Fire-Safety Product Catalog (`/admin/products`, `/api/products`), Employee ID Register (`/admin/id-register`), and company announcements. | Admin | Must-Have | Partially Wired |
| `FR-ADMIN-03` | Internal staff across all 5 portals shall access Shared Workspace modules: Attendance (time-in/out), Documents (uploads up to 25 MB), Calendar, and Profile. | All Internal Staff | Must-Have | UI Done (Mocked; Laravel `Storage` & CRUD in Sprint 3) |
| `FR-ADMIN-04` | System shall provide an append-only, expandable **Activity Log** (`*/activity-history`, `GET /api/history`, with Admin global view) showing detailed before/after diffs, linked references, and actor metadata, plus live **Cross-Department Action Notifications** (Topbar bell & action popups) whenever another department triggers a linked handoff or status update. | All Internal Staff, Admin | Must-Have | Partially Wired (Expandable rows & notifications in Sprint 3) |

### 3.9 Cross-Department Workflows & Status Lifecycles

#### Entity Status Lifecycles & Ownership

| Entity | Lifecycle States | Status Owner(s) |
| :--- | :--- | :--- |
| **Customer Order (`ORD-...`)** | `Pending Price Approval` *(if price override)* → `Order Placed` → `Processing` → `Delivered` / `Cancelled` | Customer (create/cancel pre-processing), Sales (approve/reject price override & deliver physical goods), After-Sales (auto-deliver on refill/install completion), Admin (override) |
| **Refill Order (`RFL-...`)** | `Service Requested` → `In Progress` → `Completed` / `Cancelled` | Customer (create/cancel), After-Sales (progress/complete) |
| **Quotation (`Q-YYYY-###`)** | `Quoted` → `Emailed` → `Approved` → `Cancelled` | Sales / Admin (`Quoted` to `Approved`/`Cancelled`; hard delete disabled) |
| **Invoice / AR (`INV-...`)** | `Posted` / `Pending Review` → `Partial Paid` / `Overdue` → `Reconciled` (`Paid`) / `Void` | Customer (submit ref), Accounting / Admin (reconcile or void with reason) |
| **Service Ticket (`HD`/`RPL`/`INS`/`AS`)** | `Open` → `Scheduled` → `In Progress` → `Completed` / `Cancelled` / `Closed` | After-Sales / Admin |
| **Collection Account (`SYNC-AR-...`)** | `Pending` → `Follow-Up Sent` / `Overdue` / `Partial Paid` → `Collected` / `Void` | Credit & Collection / Admin (`Void` is read-only from AR/Sales) |

#### Fulfillment & Delivery Ownership Matrix

| Order Type | Where It Gets Updated (Owner) | Trigger & Downstream Sync |
| :--- | :--- | :--- |
| **Brand-New Physical Goods** (`ORD-...` or physical `Q-...` — Delivery or Pickup) | **Sales Portal** (`/sales/all`, `/sales/store-sales`, `/sales/quotations`) | **Sales** flips `Order Placed` → `Processing` → `Delivered`. Deducts stock from `/api/products`, locks cancellation in Sales, starts the 1–5y warranty clock, and updates `/customer` to `Delivered`. |
| **Refills, Repairs & Installations** (`RFL-...` / `INS-...` / `RPL-...`) | **After-Sales Portal** (`Refilling, Repairs & Maintenance` or `Installation & Training`) | **After-Sales** moves the ticket `Open` → `Scheduled` → `In Progress` → `Completed`. Marking it `Completed` automatically flips the linked order in `/customer` and Sales to `Delivered` / `Completed` and locks cancellation. |
| **Mixed Orders** (Physical items + Installation/Refill) | **After-Sales** (service milestone) or **Admin** override | Keep Sales read-only on fulfillment once handed off to After-Sales—only mark the order fully `Delivered` / `Completed` when the final service ticket is completed (or via `Admin` override). |

#### Two-Track Customer Onboarding & Unified Field Mapping

Customer onboarding is anchored on **Email** as the single unique identifier across both online self-service buyers and offline B2B/walk-in clients:

- **Track A — Online Self-Registration (`/customer/login` → Sign Up):** Lightweight sign-up requiring Account Name (Full Name or Company Name), unique Email Address, and Password. Optional Contact Phone and Service & Delivery Address auto-save back to `/customer` on first checkout. Defaults to the `customer` role with access to `COD`, `Bank Transfer`, `GCash`, and `Check` (`Net 30` and `50/50 2-Gives` remain locked until `credit_approved = true`).
- **Track B — Offline / B2B Clients (`/sales/quotations`):** Sales quotes without creating user accounts/passwords (`TO:`, `Attention`, `Location`, `Mobile No.`, `Email` mirrored to `customerEmail`). If the client later registers with that same Email, the backend automatically links prior `Q-...`, `ORD-...`, and `INV-...` records to their account (`My Quotations` and `Billing` populate immediately). Repeat B2B clients requiring credit terms are either upgraded to Corporate / Credit-Approved by Admin or Credit & Collection, or provisioned in `/admin` with a temporary password requiring reset on first login.

| Account Profile (`/customer`) | Storefront Checkout (`/store`) | Sales Quotation (`/sales`) |
| :--- | :--- | :--- |
| **Account Name** | Recipient / Company Name (`contactName`) | Client / Company Name (`TO:`) |
| **Email** *(Unique Key)* | Logged-in account email | Email (`clientEmail` → `customerEmail`) |
| **Contact Phone** | Contact Phone (`contactPhone`) | Mobile No. (`clientMobile`) |
| **Service & Delivery Address** | Delivery Address | Location / Address (`clientLocation`) |
| **Contact Person** *(Optional, B2B)* | Order Notes / Recipient | Attention (`attnPerson`) |

#### Customer vs. Internal Staff Account Creation & Lifecycle

| Dimension | Customer Account (`customer`) | Internal Staff Account (`admin`, `sales`, `accounting`, `aftersales`, `credit`) |
| :--- | :--- | :--- |
| **Entry Point** | Public Sign-Up on `/customer/login` *(or Admin provisioning for B2B)* | **Admin-only** via `/admin/user-accounts` *(no public sign-up on `/login`)* |
| **Role Assignment** | Hardcoded to `customer` on the backend | Explicitly selected by `Admin` from the 5 internal roles |
| **Required Fields** | Account/Company Name, Email, Password *(Phone & Address optional at sign-up, auto-saved at checkout)* | Full Name, Work Email, Username, Assigned Role, Department |
| **Password Setup** | Chosen directly by the customer | Auto-generated temporary password or invite link, **forced password change on first login** (`must_change_password = true`) |
| **Security / MFA** | Standard Email + Password *(optional email verification link)* | Email + Password + **Email OTP MFA** *(Sprint 3)* |
| **Default Permissions** | Standard checkout (`COD`, `Bank Transfer`, `GCash`, `Check`); `Net 30` / `50/50 2-Gives` locked until Credit-approved | Immediate access strictly to their assigned portal routes |

- **Customer Account Creation Flow:** (1) Self-registration on `/customer/login` validates email uniqueness, hashes password, and forces `role = 'customer'`. (2) Backend automatically links prior `Q-...` quotes and orders matching `customerEmail` so `My Quotations` and `Billing` populate on first login. (3) First checkout saves Phone and Service & Delivery Address back to `/customer` if skipped at sign-up. (4) For B2B clients, Admin provisions or upgrades the account in `/admin/user-accounts` (`Customer Accounts` tab) and Credit & Collection flags `credit_approved = true` to unlock `Net 30` and `50/50 2-Gives`.
- **Internal Staff Account Creation Flow:** (1) Admin provisions the account in `/admin/user-accounts` (`Internal Staff` tab) with initial status `Active`. (2) System issues a one-time temporary password or invite link with `must_change_password = true`. (3) On first `/login`, staff sets a permanent password and completes **Email OTP MFA** before accessing their portal. (4) Account creation, role changes, and soft-deactivations (`is_active = false`, revoking sessions without hard-deleting historical audit logs) are recorded in `Activity Log` (`actor: admin`).

#### Unified Online & Offline Transaction Flow

Online checkouts (`/store`, `/customer`) and Offline Sales approvals (`/sales/quotations`) differ only at entry and converge into one unified downstream pipeline:

```mermaid
flowchart TD
    CAT[("Single Product Catalog (/api/products + 2026 Pricelists)")]

    subgraph Online["Track A: Online Self-Service"]
        O1["Storefront (/store) or Quick Order (/customer)"]
        O2["Checkout: Fixed Price + Payment Method (COD, Bank, GCash, Check, Net 30, 50/50)"]
        O1 --> O2
    end

    subgraph Offline["Track B: Offline / B2B Sales (/sales/quotations)"]
        F1["Walk-in, Phone, Viber, Email, or B2B Inquiry"]
        F2["Draft Quote (Quoted): Q-YYYY-### + customerEmail"]
        F3["Emailed (Viber/Email): Official or Blue EMAILED PDF"]
        F4["Approved Modal: Select PO Payment Terms"]
        F5["Approved: Dual EMAILED + SERVED Stamped PDF"]
        F1 --> F2 --> F3 --> F4 --> F5
    end

    CAT -.->|"Live Prices"| O1
    CAT -.->|"Live Prices"| F2

    CONV["CONVERGENCE POINT: handoffApprovedSalesDeal / Atomic Laravel Handoff"]
    O2 -->|"ORD / RFL"| CONV
    F5 -->|"Q-YYYY-###"| CONV

    subgraph Downstream["Unified Downstream Portals"]
        SALES["Sales: Approved Order / Revenue"]
        AR["Accounting AR: INV-YYYY-#### (+30d for Net 30 / 50-50)"]
        AS["After-Sales: RPL / INS Ticket (3-day SLA)"]
        CC["Credit & Collection: Pre-Due -> Soft -> Hard -> Legal"]
        CUST["Customer Portal: Tracking, Billing, Receipts & My Quotations"]
    end

    CONV --> SALES
    CONV --> AR
    CONV -->|"If Refill / Install"| AS
    CONV -->|"If Net 30 / 50-50"| CC
    CONV -->|"Online or Matched Email"| CUST

    CUST -->|"Submit Payment Ref"| AR
    AR -->|"Daily Aging (DPD > 0)"| CC
    CC -->|"Partial Paid / Collected Write-Back"| AR
    AR -->|"Paid / Reconciled / Void Sync"| CUST
    AR -->|"Auto-Close Collected / Void"| CC
    AS -->|"Completed -> Delivered + 1-5y Warranty"| CUST
```

---

## 4. Interface Requirements

### 4.1 User Interfaces

- **Frontend Stack:** React 19 + Vite 6 SPA using Vanilla CSS (`src/styles/`).
- **Unified Shell:** All 5 internal portals render inside `<DashboardLayout />` (`<Topbar />`, `<Sidebar />`, `<Outlet />`, `<Footer />`), driven by `src/config/portal-config.js`.
- **Cross-Tab Live Sync (Must-Have):** All internal portal views (Admin, Accounting, Sales, After-Sales, Credit & Collection) and the Customer Portal listen to `window` `storage` (`STORAGE_KEYS.DEPARTMENT_RECORDS`, `CUSTOMER_ORDERS`, `STORE_CART`, `ACTIVE_SESSION`, `LOGIN_HISTORY`) and `focus` events so open tabs auto-refresh without manual page reloads.
- **Theming & Responsiveness:** Light/Dark mode (`body.dark` persisted in `lgchem_theme`), LGChem cherry red tokens (`#D20A2E`), and responsive desktop/mobile layouts (`<= 900px`) with zero horizontal overflow.

### 4.2 Software & API Interfaces

- **REST API (`docs/technical/api-contract.md`):** JSON over HTTP/HTTPS (`GET`, `POST`, `PATCH`, `DELETE` under `/api/*`), configured via `VITE_API_BASE_URL` with CORS for the SPA origin.
- **Authentication & MFA:** Laravel Sanctum Bearer token / session auth (`Authorization: Bearer <token>` / `X-Session-Id`) + Email OTP MFA via Laravel Mail (`/api/auth/register`, `/api/auth/login`, `/api/auth/verify-otp`, `/api/auth/logout`).
- **File Storage & Exports:**
  - Document uploads, announcement attachments, product images, and ID photos via `multipart/form-data` using Laravel `Storage` (max **25 MB** per upload).
  - Client-side generation of Official/Stamped Quotation PDFs, Order Receipt PDFs, Division CSV/PDF reports, and barcodes via `jspdf`, `jspdf-autotable`, and `jsbarcode`.
- **Transitional Client Storage:** `localStorage`, `sessionStorage`, and `IndexedDB` (`LG_CHEM_DocumentManagement`) preserve data during frontend phases and sync across same-origin tabs.

### 4.3 Data & Database Interfaces

- **Database:** MySQL 8.0+ (`lgchem_management`, `utf8mb4_unicode_ci`).
- **Core Schemas (`database/schemas/01_*.sql` – `13_*.sql`):** `user_accounts`, `users`, `login_logout_history`, `announcements`, `attendance_records`, `calendar_records`, `documents`, `id_register`, `products`, `department_records` (with `metadata` JSON cast as `array` in Laravel), `activity_logs`, `customer_orders`, `storage_paths`, `vouchers`, and `voucher_redemptions`.

---

## 5. Performance Requirements

### 5.1 Static Performance Requirements

- **Concurrent Roles:** System shall support simultaneous authenticated sessions across all 6 user roles without cross-role data leakage.
- **Upload Capacity:** File uploads via Laravel `Storage` shall support attachments up to **25 MB**.
- **Build Integrity:** Production builds (`npm run build`) shall complete with **0 errors and 0 warnings**.
- **Viewport Support:** UI shall render cleanly across desktop and mobile viewports (`<= 900px`) with zero horizontal overflow.

### 5.2 Dynamic Performance Requirements

- **Lazy Loading:** Portal routes shall be lazy-loaded via React Router to minimize initial bundle size.
- **Responsiveness & Batching:** Cross-tab `storage`/`focus` refreshes and API pagination/filtering shall keep UI interactions responsive, targeting sub-second standard CRUD responses on local/production Laravel + MySQL deployments.

---

## 6. Design Constraints

### 6.1 Standards

- **Codebase Conventions:** Standard JavaScript (`.jsx`/`.js`) and Vanilla CSS only (no TypeScript, CSS frameworks, or extra UI libraries); strict `kebab-case` file/folder naming; `@/` path alias.
- **API & Git Standards:** Endpoints must match `docs/technical/api-contract.md`; commits follow Conventional Commits on feature branches merged into `dev` via Pull Request (never pushing directly to `dev` or `main`).

### 6.2 Resource Limits

- **Team & Cadence:** 4-person development team operating in 1-week sprints (8 hrs/day) with zero-overlap portal folder ownership.
- **Payment Processing Constraint:** No third-party payment gateway integration in the current release; payments rely on manual reference verification and Accounting AR reconciliation.

### 6.3 Operating Environment

- **Frontend:** Modern evergreen desktop and mobile web browsers (with Service Worker support for offline contact fallback).
- **Backend:** PHP 8.2+ / Laravel REST API with Laravel Sanctum, Laravel Mail, and Laravel Storage.
- **Database:** MySQL 8.0+.

### 6.4 Policies & Business Rules

- **BR-01 (Online vs. Offline Ordering & Sales-Issued Voucher Guardrail):** Standard fixed-price products and cylinder refills are ordered directly via `/store` or `/customer` and auto-approve on checkout. Customers cannot enter arbitrary unit prices or percentages at checkout. For negotiated rates (phone, Viber, or B2B discussions), **Sales** or **Admin** either (a) issues a pre-approved **Voucher / Quote Code** (optionally locked to the client's email, with expiry and usage cap, validated server-side via `13_vouchers.sql`) that the customer redeems in a single `Voucher / Quote Code` field at checkout, or (b) edits per-item unit prices directly in `/sales/quotations` or `/sales/store-sales` for complex custom quotes. Every voucher issuance, deactivation, and redemption is logged in `activity_logs`. Registered B2B customers matched by `customerEmail` may view their Sales quotations read-only under `My Quotations` in `/customer`.
- **BR-02 (DR-Driven Credit Terms, Due Date & Withholding Tax Alignment):** At Sales `Approved`, AR invoices are created as `Pending Review` (supporting 50% DP / advance payments) with a blank `dueDate` displaying `Pending Delivery` (not `Due Today` / `Overdue`). Once marked `Delivered` with Delivery Receipt metadata (`drNo`, `deliveredAt`, `deliveryDate`, `dateDispatched`, `dateReceived`, `receivedBy`, `receivedByPosition`), any AR invoice still in `Pending Review` flips to `Posted` (leaving already `Partial Paid` or `Reconciled` invoices untouched), sets `dueDate` (`deliveredDate + 30 days` for `Net 30` / `50/50 2-Gives`; `deliveredDate` for `COD`), and enables Credit & Collection sync and DPD aging. When Accounting applies Withholding Tax (`1%`, `2%`, or `2% + 5% Government`, computed on Net of VAT `Total / 1.12`), AR, Credit & Collection, and Customer Portal reflect `netCollectible` (falling back to gross invoice amount otherwise). In Sprint 3, storefront checkout visibility for `Net 30` and `50/50 2-Gives` shall be restricted to credit-approved Corporate/B2B accounts.
- **BR-03 (2026 LGChem Warranty Matrix):** Warranty duration follows the official 2026 LGChem policy starting on `Delivered` / `Completed` date: Dry Chemical & AFFF (`2 yrs` Brand New / `1 yr` Refill); HCFC-123, HFC-236fa & FM-200 (`5 yrs` Brand New / `2 yrs` Refill); CO2, PPE & Other Equipment (`1 yr`), subject to final staff warranty wording adjustments confirmed in Sprint 3 (`REV-3.1`).
- **BR-04 (Order Delivery Ownership):** Physical-only product orders are marked `Processing` to `Delivered` by **Sales**; refilling and installation orders are marked `Completed` (auto-syncing `/customer` and Sales to `Delivered` / `Completed`) by **After-Sales**. For mixed orders (physical items + refill/installation), Sales remains read-only on fulfillment once handed off to After-Sales until the final service ticket is `Completed`; **Admin** holds override authority for all cases. (Production/field staff do not log into the system; office staff update delivery/completion statuses upon receipt of signed DRs.)
- **BR-05 (Approval, Void & Audit Trail Authority):** Under the 6-role RBAC model, `sales` and `admin` may mark quotations `Approved` (with mandatory Direct vs. Scheduled Payment Type & PO Payment Terms); `accounting` and `admin` may mark AR invoices `Reconciled` or `Void` (requiring a mandatory reason). Hard delete buttons are prohibited across all operational department portals (Sales, Accounting, After-Sales, Credit & Collection)—records use audit-safe `Cancel`, `Void`, or `Close` transitions recorded in the append-only `activity_logs` table.
- **BR-06 (Single Source of Truth for Payments):** Accounting AR owns the authoritative `Paid / Reconciled` and `Void` invoice states. AR updates automatically sync to `/customer` and Credit & Collection, and payments logged in Credit & Collection write back to the linked AR invoice without creating duplicate records.
- **BR-07 (Post-Approval Cancellation Cascade):** Cancelling an `Approved` quotation (with mandatory reason) automatically voids unpaid AR invoices (warning Accounting if already `Paid / Reconciled` for manual credit memo handling), cancels/closes open After-Sales tickets, marks linked Credit & Collection entries read-only `Void`, and cancels non-delivered Customer orders.
- **BR-08 (Authentication & Email MFA Policy):** Customer auth (`/customer/login`, `/customer/register`) is separated from internal staff auth (`/login`). In Sprint 3, Email OTP MFA via Laravel Mail shall be required for all internal staff and Admin roles (`admin`, `accounting`, `sales`, `aftersales`, `credit`); `customer` accounts bypass MFA for frictionless checkout.
- **BR-09 (Customer Onboarding, Email-Matched Claiming, Password Resets & Credit vs. Login Separation):** One account per unique Email address prevents duplicate profiles between offline quotes and online sign-ups. Public registration at `/customer/login` can only create `customer` accounts (internal staff accounts are strictly provisioned by `Admin` with `must_change_password = true` on first login). Customers handle their own password resets via **Forgot Password** on `/customer/login`, while Admin can trigger resets or soft-deactivate/reactivate accounts (`is_active = false`, revoking active sessions without hard-deleting historical quotations, invoices, or audit logs) in `/admin/user-accounts` (split into **Internal Staff** and **Customer Accounts** tabs). Route guards strictly separate `/customer/login` (rejects internal roles) and `/login` (rejects `customer` accounts). Credit status is strictly separate from login status: if Credit & Collection marks a B2B client `Suspended` or `Over Limit`, they remain able to log into `/customer` to view balances and submit payment proofs—only `Net 30` / `50/50 2-Gives` checkout is blocked; only Admin deactivating an account blocks login.
- **Security Policy:** Demo login fixtures are strictly for local development; production credentials, API keys, and binary installers (`*.msi`, `*.exe`) must never be committed to Git.

---

## 7. Non-Functional Requirements

- **Security:** Bcrypt/Argon2 password hashing, Laravel Sanctum token/session auth + Email OTP MFA for staff/Admin, server-side RBAC middleware, `FormRequest` input validation, and no hardcoded production credentials.
- **Usability & Accessibility:** Consistent LGChem brand tokens (`#D20A2E`), semantic feedback colors (`success`, `warning`, `info`, `danger`), Light/Dark mode (`body.dark`), and responsive desktop/mobile (`<= 900px`) with zero horizontal overflow.
- **Reliability:** Clean production builds (`npm run build`), branded 404 recovery screen, cached offline contact fallback, and atomic server-side transactions for cross-portal handoffs in Sprint 3.
- **Portability & Maintainability:** Modular portal-owned directories (`src/pages/<portal>/`), schema-driven division pages, and standard REST/JSON + MySQL 8.0 architecture.

---

## 8. Preliminary Schedule and Budget

### 8.1 Preliminary Schedule (4-Sprint Roadmap)

| Sprint | Focus | Status |
| :--- | :--- | :--- |
| **Sprint 1** | Foundation, Auth, Admin & Specialized Accounting | Completed |
| **Sprint 2** | Parallel Department Portal Build & Cross-Portal Sync (`PR #13`–`#24`) | Completed |
| **Sprint 3** | PHP/Laravel Backend, MySQL 8.0, Sanctum + Email MFA, Atomic Handoffs & Live API Switchover | In Progress |
| **Sprint 4** | End-to-End QA, 6-Role RBAC/Security Audit, Mobile/Dark-Mode Audit & Production Release (`dev` to `main`) | Planned |

### 8.2 Preliminary Budget

- **Development Team:** 4 internal project developers (Bryan T. Cuellar, John Wayne S. Landong, Terrence John B. Manlapaz, Raymark L. Oronan).
- **Infrastructure & Deployment:** Local development/capstone environment; production hosting, domain (`lgchemt.com.ph`), SSL, and SMTP mail service costs are managed directly by LGChem Trading & Manufacturing.

---

## 9. Appendices

### 9.1 Definitions, Acronyms & Abbreviations

| Term | Definition |
| :--- | :--- |
| **SRS** | Software Requirements Specification |
| **SPA** | Single-Page Application |
| **RBAC** | Role-Based Access Control |
| **MFA / OTP** | Multi-Factor Authentication / One-Time Password |
| **AR / AP** | Accounts Receivable / Accounts Payable |
| **GL / FP&A** | General Ledger / Financial Planning & Analysis |
| **PO / COD** | Purchase Order / Cash on Delivery |
| **DPD / SLA** | Days Past Due / Service Level Agreement |
| **RMA** | Return Merchandise Authorization |

### 9.2 Scope Trim & Deferral Log (Decisions)

| Item / Division | Decision | Reason / Status |
| :--- | :--- | :--- |
| Sales 10 SaaS Sub-Divisions & CRM fields (`dealStage`, `winProbability`) | **Removed / Merged** | Consolidated into `All Transactions` (`/sales/all`), `Quotations & Direct Sales` (`/sales/quotations`), and `Online & Portal Orders` (`/sales/store-sales`) (`PR #17`/`#18`/`#24`) |
| Sales `Import Sample Catalog Quotes` button | **Removed** | Dev-only helper removed in `7b979f5` to prevent inflated KPIs |
| After-Sales 8 Divisions → 4 Divisions | **Consolidated** | Merged into 2 groups & 4 pages (`PR #22`) with legacy route/division aliases |
| Storefront `Flash Deals & Promotions` | **Removed** | Simplified storefront to active LGChem products & services (`PR #13`) |
| Customer `My Quotations` | **Restored (Read-Only)** | B2B customers matched via `customerEmail` view Sales quotes & download PDFs (`PR #19`) |
| Credit & Collection Business Credit (5 → 3 views) | **Consolidated (Done)** | Retired `Secured vs. Unsecured` & `Term Lengths` with legacy redirects; kept 3 core views (`Installment & Term 50/50 2-Gives`, `Revolving & Open`, `Trade & Commercial`) |
| Accounting `FP&A` vs. Specialized `Financial/Managerial` | **Phase 1B / Under Review** | Kept in `dev` for v1.0; candidate to streamline if staff use one monthly report set |
| Shared `Attendance` & `Calendar` in every portal | **Keep (v1.0) / Review** | Kept in all 5 internal portals as built in `dev` |
| Hard Delete Buttons Across Operational Portals | **Removed / Replaced** | After-Sales & Sales already removed hard Delete (`PR #30` / Sales Cancel flow); Accounting and Credit & Collection to remove remaining hard delete buttons in Sprint 3 (`REV-3.6`) |
| Self-Service `Use agreed price / discount` Checkout Inputs | **Replaced in Sprint 3 (`US-3.6`)** | Replaced with Sales-issued **Voucher / Quote Codes** (`13_vouchers.sql`) validated server-side so pricing authority stays strictly with Sales/Admin |

### 9.3 References

- `docs/planning/scrum-plan.md` — Scrum team ownership, ceremonies, Definition of Done, and Sprint 1–4 user stories.
- `docs/technical/api-contract.md` — Backend REST API endpoints and `department_records.metadata` JSON contract.
- `docs/technical/color-palette.md` — LGChem brand and semantic color tokens.
- `docs/guides/user-manual.md` — End-user and staff portal manual.
- `database/schemas/` — MySQL 8.0 table definitions (`01_*.sql` – `13_*.sql`).
