# LGChem Management System — User Manual

Welcome to the **LGChem Trading & Manufacturing — Management System** user manual. This guide walks visitors, customers, department staff, and administrators through everyday workflows across all portals.

---

## 1. Quick Access & System Entry Points

| Surface | URL Path | Intended Users |
| :--- | :--- | :--- |
| **Company Website** | `/` | Public visitors, prospective B2B & retail buyers |
| **Fire Safety Storefront** | `/store` | Visitors and signed-in customers shopping for equipment |
| **Customer Sign In / Sign Up** | `/customer/login`, `/customer/register` | Retail & Corporate/B2B customers |
| **Customer Portal** | `/customer` | Signed-in customers tracking orders, billing, quotes & service |
| **Internal Staff & Admin Login** | `/login` | LGChem staff (`admin`, `sales`, `accounting`, `aftersales`, `credit`) |
| **Internal Department Portals** | `/admin`, `/sales`, `/accounting`, `/after-sales`, `/credit-collection` | Authenticated LGChem staff by assigned role |

> **Note on Auth Separation:** Customer accounts sign in only at `/customer/login`. Internal staff and Admin accounts sign in only at `/login`.

---

## 2. User Roles & Local Demo Accounts

For local testing and demonstrations (prototype mode prior to live Laravel Sanctum deployment), the following demo fixtures are available:

| Role | Login Page | Username | Password | Default Portal |
| :--- | :--- | :--- | :--- | :--- |
| **Customer** | `/customer/login` | `customer` *(or `customer@lgchem.com.ph`)* | `customer123` | `/customer` |
| **Sales** | `/login` | `sales` | `sales123` | `/sales` |
| **Accounting** | `/login` | `accounting` | `accounting123` | `/accounting` |
| **After-Sales** | `/login` | `aftersales` | `aftersales123` | `/after-sales` |
| **Credit & Collection** | `/login` | `credit` | `credit123` | `/credit-collection` |
| **Administrator** | `/login` | `admin` | `admin123` | `/admin` *(can switch to all 5 portals)* |

---

## 3. Public Website & Fire Safety Storefront (`/`, `/store`)

### 3.1 Browsing & Adding to Cart

1. Open `/` to view LGChem's company profile, certifications, Alabang Main Office, Bacoor Plant, and official hotlines.
2. Click **Products** (or visit `/store`) to browse active fire-safety products and services.
3. Use the **Search bar** or **Category tiles** to filter items.
4. Click a product card to open the **Product Details** popup, adjust quantity (`-` / `+`), and click **Add to Cart** or **Save to Wishlist**.
5. Open the slide-in **Cart Drawer** from the top-right cart button to adjust quantities, switch to your **Wishlist** tab, or click **Proceed to Checkout**.

### 3.2 Guided Storefront Checkout

1. Sign in as a customer (if not already signed in) — your saved **Account Name**, **Phone**, and **Service & Delivery Address** auto-fill automatically and save back to your profile on checkout.
2. Choose your **Fulfillment** option (**Delivery**, **Alabang Main Office Pickup**, or **Bacoor Plant Pickup**).
3. Choose a **Payment Method**:
   - **Standard:** `Cash on Delivery (COD)`, `Bank Transfer`, `GCash`, or `Check Payment`.
   - **Credit Terms (B2B / Credit-Approved):** `Company Terms (Net 30)` or `50/50 2-Gives` (30-day maturity).
4. **Optional Agreed Price / Discount:** If you negotiated a special rate with LGChem Sales or Management, toggle **Use agreed price / discount**, enter the agreed price or discount, and select an **Agreement Reference** (*Boss Call*, *Viber / Chat*, *Loyal Rate*, or *Bulk Quote*).
   - Standard fixed-price orders auto-approve immediately.
   - Orders using an agreed price/discount enter **`Pending Price Approval`** so Sales can verify the rate before Accounting issues the invoice.

---

## 4. Customer Portal (`/customer`)

### 4.1 Overview Tab (Active & Past Orders)

- **Active & Processing Orders:** Track order status (`Pending Price Approval`, `Order Placed`, `Processing`, `Service Requested`), billing status (`Unpaid`, `Pending Verification`, `Partial Paid`, `Paid`, `Void`), and active After-Sales ticket progress.
- **Submit Payment Reference:** On unpaid non-COD orders (`Bank Transfer`, `GCash`, `Check`, `Net 30`, `50/50 2-Gives`), click **Submit Payment Ref** and enter your transaction/check reference number, amount paid, and date. Billing updates to `Pending Verification` and notifies Accounting AR.
- **Modify / Cancel Order:** Pending orders (before processing/delivery) can be modified or cancelled using the dedicated **Cancel** drawer with 1-click cancellation reasons.
- **Request Service / Warranty (Delivered Orders):** Click **Request Service** beneath a delivered order to schedule refilling, maintenance, or warranty support with zero free-text typing.
- **Order Inquiry:** For active orders, click **Order Inquiry** to route a ticket directly to the After-Sales Help Desk.

### 4.2 Quick Order / Refill Button

Click the floating **Quick Order / Refill** button at the bottom-right of `/customer` to place a fast brand-new extinguisher order or cylinder refilling request across all 7 official 2026 fire extinguisher types with live cost estimates and automatic 1–5 year warranty calculations.

### 4.3 My Quotations & Account History

- **My Quotations:** B2B customers matched by email can view their Sales quotations (`Quoted`, `Emailed`, `Approved`, `Cancelled`) read-only and click **Save Quote PDF** to download an official quotation copy.
- **My Account & History Tab:** View or edit your account profile, search/filter all historical orders and service tickets, and export overall statements (CSV/PDF) or individual receipts.

---

## 5. Sales Portal (`/sales`)

### 5.1 Navigation Views

- **Overview (`/sales`):** Pipeline KPIs, revenue totals, and recent transactions.
- **All Transactions (`/sales/all`):** Combined view of both offline quotations and online orders.
- **Quotations & Direct Sales (`/sales/quotations`):** Offline walk-in, phone, Viber, email, and B2B quotations (`Q-YYYY-###`).
- **Online & Portal Orders (`/sales/store-sales`):** Incoming checkouts from `/store` and `/customer`.

### 5.2 Standard Sales Workflow

1. **Create Quotation (`Quoted`):** Add client details (`TO:`, `Attention`, `Location`, `Mobile`, `Email`), pick items from the 2026 Brand New / Refilling pricelist, and apply any upfront PHP discount.
2. **Send Quotation (`Emailed`):** Click **Send / Email** to log Viber/Email delivery and export an Official or blue `EMAILED` stamped PDF.
3. **Approve Deal (`Approved`):** Click **Confirm Approved**, select the client's PO Payment Terms (`COD`, `Bank Transfer/GCash`, `Check`, `Net 30`, `50/50 2-Gives`), and confirm.
   - Automatically generates an **Accounting AR** invoice (`INV-...`), an **After-Sales** ticket (`RPL-...` / `INS-...`) when refilling or installation applies, a **Credit & Collection** entry for `Net 30` / `50/50 2-Gives`, and a linked **Customer Portal** record.
   - Exports dual `EMAILED + SERVED` stamped PDFs.
4. **Review Customer Price Overrides (`Pending Price Approval`):** On self-service orders using an agreed price/discount, review the official vs. agreed amount and Agreement Reference, then click **Approve Price** (releases downstream handoffs) or **Reject** (cancels the order and logs to Activity Log).
5. **Cancel Deal (`Cancelled`):** Available before delivery with a mandatory reason; automatically voids unpaid AR invoices, cancels open After-Sales tickets, marks Credit entries read-only `Void`, and cancels the Customer order.

---

## 6. Accounting Portal (`/accounting`)

### 6.1 Operational & Specialized Divisions

- **Common Operational Divisions:** Accounts Receivable (AR), Accounts Payable (AP), General Ledger (GL), Payroll Accounting, and Financial Reporting & FP&A.
- **Specialized Accounting Functions:** Cost, Financial, Internal Audit & Controls, Managerial, and Tax Accounting.

### 6.2 Reconciling & Voiding AR Invoices

1. Open **Accounts Receivable (AR)** to view invoices generated from Sales approvals and online checkouts (`INV-YYYY-XXXX`), including customer-submitted payment references.
2. **Verify & Reconcile:** Edit the invoice to record `Paid Amount` and set status to **`Partial Paid`** or **`Reconciled`** (`Paid`). Changes automatically sync to the Customer Portal and Credit & Collection.
3. **Void Invoice:** To void an erroneous or cancelled invoice, select **`Void`** and enter a mandatory void reason. Linked Customer and Credit entries update to read-only `Void`.
4. **Export Official Sales Invoice PDF:** Click the row PDF export button on any AR invoice to generate a 1-page A4 **LGCHEM TRADING & MFG. Sales Invoice** PDF with BIR VAT breakdown, Terms & Conditions, payment standing, and customer receipt signature lines.

---

## 7. After-Sales Portal (`/after-sales`)

### 7.1 Consolidated Service Divisions

- **Customer Support:** `Help Desk & Inquiries` (general inquiries, order follow-ups, customer feedback).
- **Technical & Field Service:**
  - `Refilling, Repairs & Maintenance` (`RPL-...` / `RFL-...`)
  - `Installation & Training` (`INS-...`)
  - `Warranties, Returns & Replacements` (`WRN-...`)

### 7.2 Managing Tickets (Audit-Safe Workflow)

1. Filter tickets by status, priority (`Low`, `Medium`, `High`, `Urgent`), or search by reference/customer.
2. Update ticket progress inline (`Open` → `Scheduled` → `In Progress` → `Completed`).
   - Marking a Refill or Installation ticket **`Completed`** automatically flips the linked Customer Portal order to **`Delivered`**.
3. **Inspect Activity Timeline:** Click **Edit** on any ticket to update SLA/technician details and review the embedded **Ticket & Order Activity Timeline** showing every lifecycle transition.
4. **Cancel Ticket (No Hard Delete):** Hard deletion is disabled to protect audit trails. Click the **Cancel (`Ban`)** button on an active ticket, enter an optional reason, and click **Confirm Cancel**. `Cancelled` and `Closed` tickets lock to read-only status pills and sync back to the Customer Portal.

---

## 8. Credit & Collection Portal (`/credit-collection`)

### 8.1 Business Credit Facilities (3 Active Views)

- **Installment & Term Credit (50/50 2-Gives)**
- **Revolving & Open Credit**
- **Trade & Commercial Credit**

Track client credit limits, utilized amounts, utilization percentage alerts (`>85%` amber, `>100%` red), and risk ratings.

### 8.2 Collection Stages (4 Stages)

- **Preventive & Pre-Due** (`DPD <= 0`)
- **Soft & Early Collections** (`1–30 DPD`)
- **Hard & Late-Stage Collections** (`31–90 DPD`)
- **Third-Party & Legal Collections** (`90+ DPD`)

1. Overdue and credit-term Accounting AR invoices (`SYNC-AR-*`) sync automatically into the matching collection stage.
2. Log follow-ups, assign payment plans, and update collection statuses (`Follow-Up Sent`, `Partial Paid`, `Collected`).
3. **`Partial Paid` / `Collected` Write-Back:** Recording a payment automatically writes back to the linked Accounting AR invoice without creating duplicate records.
4. **`Void` Guard:** Invoices voided in Accounting or cancelled in Sales appear as read-only **`Void`** rows and cannot be modified.

---

## 9. Admin Portal (`/admin`)

- **Admin Portal Switcher (Topbar):** Use the custom portal switcher in the top bar to jump directly between **Admin Portal**, **Accounting**, **Sales**, **After-Sales**, and **Credit & Collection** while keeping your `admin` session attribution.
- **User Accounts (`/admin/user-accounts`):** Manage accounts in two separate tabs (**Internal Staff** and **Customer Accounts**). Create staff accounts, assign roles, approve/deactivate accounts, or reset passwords.
- **Product Inventory (`/admin/products`):** Add, edit, or update pricing and stock quantities for the central fire-safety product catalog.
- **Employee ID Register (`/admin/id-register`):** Manage employee ID records, photos, and printable ID cards.
- **Login History (`/admin/login-history`):** Filter authentication events across all 6 roles and export append-only CSV logs.
- **Global Activity Log (`/admin/activity-history`):** View the unfiltered cross-department audit feed with department filters, action filters, search, and CSV export.

---

## 10. Shared Workspace Tools & General Tips

All 5 internal portals include the following shared sidebar tools:

- **Activity Log (`*/activity-history`):** Append-only department audit log tracking creations, status changes, approvals, payment references, reconciliations, voids, and cancellations (with CSV export).
- **Attendance, Calendar, Documents & Profile:** Daily time-in/out tracking, company schedule, document uploads (up to 25 MB), and personal profile settings.
- **Light & Dark Mode:** Toggle the sun/moon icon in the top bar; your preference persists automatically (`lgchem_theme`).
- **Live Cross-Tab Sync:** Keeping multiple portals open in separate browser tabs updates tables and statuses automatically when switching tabs or saving records.
- **Offline Support & Direct Contacts:** If your internet connection drops, an offline hotline banner appears and a cached offline page provides LGChem's direct contact numbers:
  - **Alabang Main Office:** `(02) 8809-4889` | **Mobile / Viber:** `0917 133 3207`
  - **Email:** `sales@lgchem.com.ph`
