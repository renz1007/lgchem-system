# LGChem Management System — Backend REST API Contract

This document defines the REST JSON endpoints expected by the React + Vite frontend (`src/services/api-client.js`) when `VITE_API_BASE_URL` is configured, mapped to the MySQL 8.0 schemas in `database/schemas/`.

## General Conventions

- **Base URL:** Configured via `VITE_API_BASE_URL` (e.g. `http://localhost:8000`).
- **Content-Type:** `application/json` (except binary uploads using `multipart/form-data`).
- **Session Header:** `X-Session-Id: <sessionId>` (or `HttpOnly` cookie session in production).
- **Database:** `lgchem_management` (MySQL 8.0+, `utf8mb4_unicode_ci`).

## 1. Authentication & Email MFA (`01_user_accounts.sql`, `02_users_and_profiles.sql`, `03_login_logout_history.sql`)

- `POST /api/auth/login` — Authenticate username/email + password; returns `{ user, sessionId }` or `{ mfaRequired: true }`.
- `POST /api/auth/register` — Public customer self-registration (`/customer/login` → Sign Up); enforces `role: 'customer'` (internal staff accounts are Admin-provisioned via `/admin/user-accounts`).
- `POST /api/auth/verify-otp` — Verify email MFA code.
- `POST /api/auth/logout` — Record `LOGOUT` in `login_logout_history` and invalidate session.
- `GET /api/admin/accounts` — List `user_accounts`.
- `POST /api/admin/accounts` — Create account in `user_accounts` and log `ACCOUNT_CREATED`.
- `PATCH /api/admin/accounts/:id` — Update role/status (`Active`, `Pending`, `Deactivated`).
- `DELETE /api/admin/accounts/:id` — Remove account.
- `GET /api/admin/login-history` — Query `login_logout_history`, `v_login_logout_totals`, and `v_active_sessions`.

## 2. Department CRUD & Accounting Sales Summary (`10_department_records.sql`)

Used by `src/services/department-records-service.js`:

- `GET /api/departments/:portalKey/records?division=...` — List records for `accounting`, `sales`, `after-sales`, or `credit-collection`.
- `POST /api/departments/:portalKey/records` — Create record (`title`, `category`, `referenceNo`, `amount`, `status`, `recordDate`, `division`, `notes`, optional `metadata` JSON for division-specific fields).
- `PATCH /api/departments/:portalKey/records/:id` — Update status, core fields, or `metadata` JSON.
- `DELETE /api/departments/:portalKey/records/:id` — Delete record (`204 No Content` or `{ deleted: true, id }`).

### Division `metadata` JSON Contract (`department_records.metadata`)

Laravel casts `metadata` as an `array` (`protected $casts = ['metadata' => 'array']`). Keep keys consistent across Sprint 2 React forms and Sprint 3 Laravel validation:

- **Accounting — Specialized Functions:**
  - *Cost Accounting:* `costCenter`, `standardCost`, `unitsProduced`
  - *Financial Accounting:* `accountCode`, `entrySide` (`Debit` | `Credit`), `fiscalPeriod`
  - *Internal Audit & Controls:* `auditArea`, `severity` (`Low` | `Medium` | `High` | `Critical`), `targetCloseDate`
  - *Managerial Accounting:* `departmentLine`, `budgetedAmount`, `marginPercent`
  - *Tax Accounting:* `birForm`, `taxableBase`, `filingDeadline`
- **Accounting — Common Operational Divisions:**
  - *AR / AP:* `counterparty`, `dueDate` *(set on delivery/DR; blank shows `Pending Delivery`)*, `paidAmount`, `withholdingTaxRate` (`0` | `1` | `2` | `7` for `2% + 5% Gov`), `withholdingTaxAmount`, `netCollectible` *(gross minus withholding tax on `Total / 1.12`; falls back to gross)*, `freightType` (`Land` | `Sea Freight` | `Air Freight`), `freightAmount`, `agingBucket`, plus shared delivery/DR keys: `drNo`, `deliveredAt`, `deliveryDate`, `dateDispatched`, `dateReceived`, `receivedBy`, `receivedByPosition`
  - *General Ledger:* `accountCode`, `entrySide`, `fiscalPeriod`
  - *Payroll Accounting:* `employeeName`, `payPeriod`, `grossPay`, `deductions`, `netPay`
  - *Financial Reporting & FP&A:* `fiscalPeriod`, `forecastAmount`, `variancePercent`
- **After-Sales:** `customerName`, `orderRef`, `priority` (`Low` | `Medium` | `High` | `Urgent`), `slaDueDate`, `assignedTech`, plus shared delivery/DR keys (`drNo`, `deliveredAt`, `deliveryDate`, `dateReceived`, `receivedBy`, `receivedByPosition`)
- **Credit & Collection:** `clientName`, `creditLimit`, `utilizedAmount`, `creditTerm`, `dueDate` *(delivery-based)*, `netCollectible`, `lastFollowUp`, plus shared delivery/DR keys (`drNo`, `deliveredAt`, `deliveryDate`, `dateDispatched`, `dateReceived`, `receivedBy`, `receivedByPosition`)
- **Sales:** `clientName`, `customerEmail`, `attnPerson`, `clientLocation`, `clientMobile`, `paymentTerms`, `agreedPrice`, `lineItems`, `freightType`, `freightAmount`, `channel`, `revision`, plus shared delivery/DR keys (`drNo`, `deliveredAt`, `deliveryDate`, `dateDispatched`, `dateReceived`, `receivedBy`, `receivedByPosition`)

## 3. Products (`09_products.sql`)

- `GET /api/products` — List from `product_inventory` view.
- `GET /api/products/:id/image` — Stream `product_image` BLOB with `image_mime_type`.
- `POST /api/products` — Create product (`product_name`, `sku`, `category`, `unit`, `cost_price`, `profit_margin`, `selling_price`, `profit_per_item`, `stock_quantity`, `product_status`, `description`, `product_image`).
- `PATCH /api/products/:id` — Update product fields/image.
- `DELETE /api/products/:id` — Delete product.

## 4. Operational Modules (`04_announcements.sql` – `08_id_register.sql`)

- **Announcements:** `GET/POST/DELETE /api/announcements`, `GET /api/announcements/:id/attachment`.
- **Attendance:** `GET/POST /api/attendance`, `PATCH /api/attendance/:id/timeout`.
- **Calendar:** `GET/POST/PATCH/DELETE /api/calendar`.
- **Documents:** `GET /api/documents/types`, `GET/POST/DELETE /api/documents`, `GET /api/documents/:id/download`.
- **ID Register:** `GET/POST/DELETE /api/id-register`, `GET /api/id-register/:employeeId/photo`.

## 5. Centralized Activity & Audit Log (`11_activity_logs.sql`)

Used by `src/services/activity-log-service.js`, `<ActivityTimeline />`, and `/<portal>/activity-history`:

- `GET /api/history` — Read-only, append-only audit feed sorted newest-first (`created_at DESC`).
  - **Query parameters (all optional):**
    - `department` — `sales` | `accounting` | `after_sales` | `credit` | `customer` | `admin` (non-admin tokens should be scoped to their own department on the server; `admin` may omit or filter across all departments).
    - `entity_ref` — Exact record reference (e.g., `ORD-2026-1101`, `Q-2026-1001`, `INV-2026-888301`, `RPL-202611`).
    - `order_ref` — Shared parent order reference to fetch a cross-department chain.
    - `refs` — Comma-separated references matched against `entity_ref` or `order_ref` (used by `<ActivityTimeline />`).
    - `action` — `CREATED` | `UPDATED` | `STATUS_CHANGED` | `APPROVED` | `EMAILED` | `RECONCILED` | `PAYMENT_SUBMITTED` | `PRICE_APPROVED` | `PRICE_REJECTED` | `VOIDED` | `CANCELLED`.
  - **Response item shape:** `{ id, department, entityType, entityRef, orderRef, action, summary, oldValue, newValue, actorName, actorRole, createdAt }`.
- **Write Rules:** No public `POST`, `PATCH`, or `DELETE` endpoints. Laravel services write rows via `ActivityLog::record(...)` inside the same database transaction as each state transition so failed operations never leave orphan history.

## 6. Sales-Issued Vouchers & Redemptions (`13_vouchers.sql`)

Placed in `backend/routes/api/departments.php` (management guarded by `role:sales,admin`). All discount math runs server-side; the frontend never submits a trusted discount amount.

- `GET /api/vouchers?status=...&search=...&customer_email=...` — List/filter vouchers (`active` | `expired` | `deactivated` | `exhausted`). **Sales & Admin only.**
- `POST /api/vouchers` — Issue a new voucher (`code`, `discountType`: `percent` | `fixed` | `override_total`, `discountValue`, optional `minOrderAmount`, `maxUses` default `1`, optional `customerEmail` lock, optional `expiresAt`, optional `referenceNote`). Returns `201 Created` and logs `VOUCHER_CREATED` in `activity_logs`. **Sales & Admin only.**
- `PATCH /api/vouchers/:id/deactivate` — Soft-revoke a voucher (`isActive = false`, optional `reason`) and log `VOUCHER_DEACTIVATED` in `activity_logs`. No `DELETE` endpoint is exposed. **Sales & Admin only.**
- `POST /api/vouchers/validate` — Validate `{ code, subtotal, customerEmail }` for checkout preview.
  - **Success (`200 OK`):** `{ valid: true, code, discountType, discountValue, discountApplied, finalTotal, referenceNote }`.
  - **Errors:** `404` `VOUCHER_NOT_FOUND`; `422` `VOUCHER_INACTIVE`, `VOUCHER_EXPIRED`, `VOUCHER_EXHAUSTED`, `VOUCHER_EMAIL_MISMATCH`, or `VOUCHER_MIN_ORDER_NOT_MET` (each with a user-facing `message`).
- **Checkout Redemption (`POST /api/customer/orders`):** Accepts optional `voucherCode`. Inside `DB::transaction(...)`, locks the voucher row (`SELECT ... FOR UPDATE`), re-validates all constraints, computes `discountApplied` and `finalTotal` (clamped `>= 0`), increments `used_count`, inserts an append-only row in `voucher_redemptions`, and logs `VOUCHER_REDEEMED` in `activity_logs`.


