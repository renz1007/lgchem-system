# LG CHEM Trading & Manufacturing — Management System

A web-based business management system and fire safety product storefront for **LG CHEM Trading and Manufacturing Services** (Alabang, Muntinlupa City, Metro Manila, Philippines).

The platform brings together a public company website, an e-commerce fire-safety catalog, role-based authentication, an executive admin portal, and dedicated departmental workspaces for **Accounting**, **Sales**, **After-Sales**, and **Credit & Collection**.

> **Project Status:** Frontend prototype (static HTML/CSS/JavaScript). Data is currently persisted client-side in browser storage (`localStorage`, `sessionStorage`, and `IndexedDB`) while backend/MySQL integration and several sub-module views are in progress.

---

## Features

### Public & Storefront

- **Company Homepage (`index.html`)** — Brand overview, fire protection service offerings (extinguishers, suppression, fire alarms, CCTV, refilling/recharging, PPE), mission & vision, and company contacts.
- **Fire Safety Store (`pages/store/index.html`)** — Product storefront featuring category browsing, flash deals, promotions, featured items, customer account signup/verification UI, and a shopping cart persisted in `localStorage`.

### Authentication & Role Routing

- **Login & Sign-Up (`pages/auth/login.html`)** — Tabbed login/registration interface with password visibility toggles and demo role accounts (`admin`, `sales`, `accounting`, `customer`, `credit`, `aftersales`).
- **Verification Flow (`pages/auth/verification.html`)** — Email verification code UI for newly registered accounts.

### Admin Portal (`pages/admin/`)

- **Main Dashboard (`index.html`)** — Company announcements (create, edit, publish/draft, search, filter, attachments) alongside live sidebar widgets (date card, weather forecast, embedded company map, daily fire safety news, and contacts).
- **Access Account Management (`access-accounts.html`)** — User account overview and access management.
- **Employee ID Registration (`id-register.html`)** — Employee record registration with barcode generation via `JsBarcode`.
- **Attendance & Timekeeping (`attendance.html`)** — Time-in / time-out tracking and attendance record logs.
- **Document Management (`documents.html`)** — Upload, categorize, preview, download, and manage company files via `IndexedDB` (up to 25 MB per file).
- **Login/Logout History (`login-history.html`)**, **Calendar (`calendar.html`)**, and **Profile (`profile.html`)**.

### Departmental Workspaces (`pages/`)

Each department portal provides a unified workspace (`index.html`, `attendance.html`, `documents.html`, `calendar.html`, `profile.html`, Light/Dark theme toggle, and live info widgets) plus specialized sub-modules:

#### Accounting (`pages/accounting/`)

- **Operational Divisions (`operational-divisions/`):** `accounts-payable/`, `accounts-receivable/`, `financial-reporting/`, `general-ledger/`, `payroll-accounting/`
- **Specialized Functions (`specialized-functions/`):** `cost-accounting/`, `financial-accounting/`, `internal-audit/`, `managerial-accounting/`, `tax-accounting/`

#### Sales (`pages/sales/`)

- **Sales Stages (`sales-stages/`):** `account-management/`, `closing-opportunities/`, `lead-generation/`
- **Support & Operations (`support-operations/`):** `sales-enablement/`, `sales-engineering/`, `sales-operations/`
- **Channels & Markets (`channels-markets/`):** `channel-partner-sales/`, `enterprise-key-accounts/`, `inside-sales/`, `outside-field-sales/`

#### After-Sales (`pages/after-sales/`)

- **Customer Assistance (`customer-assistance/`):** `help-desk/`, `onboarding-training/`
- **Retention & Engagement (`retention-engagement/`):** `follow-ups-feedback/`, `loyalty-rewards/`
- **Returns & Exchanges (`returns-exchanges/`):** Refunds, replacements, and return portals
- **Technical & Warranty (`technical-warranty/`):** `installation-upgrades/`, `repairs-maintenance/`, `warranties-replacements/`

#### Credit & Collection (`pages/credit-collection/`)

- **Business Credit (`business-credit/`):** `installment-term-credit/`, `revolving-open-credit/`, `secured-vs-unsecured-credit/`, `term-duration-credit/`, `trade-commercial-credit/`
- **Collection Stages (`collection-stages/`):** `preventive-pre-due/`, `soft-early-stage/`, `hard-late-stage/`, `third-party-legal/`

#### Customer Portal (`pages/customer/`)

- Planned customer and referral views (`index.html`, `referrals.html` — currently stubs)

---

## Project Structure

All project directories and files follow strict lowercase **`kebab-case`**, with `index.html` at the project root as the main entry point, secondary views grouped under `pages/`, and static assets organized under `assets/`.

```text
lg-chem-system/
├── index.html                   # Main public homepage entry point
├── pages/
│   ├── accounting/              # Accounting workspace & 10 division modules
│   ├── admin/                   # Admin dashboard, access, ID register, attendance, documents, history, calendar, profile
│   ├── after-sales/             # After-sales workspace & 8 service modules
│   ├── auth/                    # Login, sign-up, and verification pages
│   ├── credit-collection/       # Credit & collection workspace & 9 credit/collection modules
│   ├── customer/                # Customer & referral portal views (placeholders)
│   ├── sales/                   # Sales workspace & 10 sales sub-team modules
│   └── store/                   # Public e-commerce fire safety storefront
├── assets/
│   ├── css/                     # Shared stylesheets (scaffolded for extraction)
│   ├── js/
│   │   ├── components/          # Shared UI components (scaffolded for extraction)
│   │   └── utils/               # Shared utilities (scaffolded for extraction)
│   └── images/
│       ├── brand/               # Company logo & banner
│       └── products/
│           ├── cctv/
│           ├── extinguishers-and-suppression/
│           ├── fire-and-smoke-detection/
│           ├── safety-and-ppe/
│           └── services/
├── docs/                        # Project notes and documentation
└── tools/                       # Local installers (MySQL 8.0 Web Community installer for planned DB backend)
```

---

## Tech Stack & External Services

- **Frontend:** Vanilla HTML5, CSS3 (with light/dark theme persistence via `lgchem_theme`), and JavaScript (ES6+)
- **Client-Side Persistence:** `localStorage`, `sessionStorage`, and `IndexedDB`
- **CDN Libraries:**
  - [Font Awesome 6.7.2](https://fontawesome.com/) — UI iconography
  - [jsPDF 2.5.2](https://github.com/parallax/jsPDF) & [jsPDF-AutoTable 3.8.4](https://github.com/simonbengtsson/jsPDF-AutoTable) — PDF export support
  - [JsBarcode 3.11.6](https://lindell.me/JsBarcode/) — Employee ID barcode generation
- **Live Dashboard Widgets (requires internet access):**
  - [Open-Meteo API](https://open-meteo.com/) — Live Alabang, Muntinlupa weather and 5-day forecast
  - [rss2json](https://rss2json.com/) + Google News RSS — Daily Philippine fire incident and safety news
  - Google Maps Embed — Company location map
- **Planned Database:** MySQL 8.0 (`tools/mysql-installer-web-community-8.0.46.0.msi`)

---

## Getting Started

No build step or package installation is required to preview the prototype.

### Option 1: Open directly in a browser

Open any entry page directly from the repository:

- Public homepage: `index.html`
- Product storefront: `pages/store/index.html`
- Login portal: `pages/auth/login.html`
- Admin dashboard: `pages/admin/index.html`
- Department dashboards:
  - `pages/accounting/index.html`
  - `pages/sales/index.html`
  - `pages/after-sales/index.html`
  - `pages/credit-collection/index.html`

### Option 2: Run with a local HTTP server (recommended)

Serving the directory over HTTP avoids browser `file://` restrictions on storage and embedded resources:

```bash
# Using Python 3
python -m http.server 8000

# Or using Node.js
npx serve .
```

Then visit `http://localhost:8000/` in your browser.

---

## Demo Accounts

> **Security Notice:** Credentials in `pages/auth/login.html` are hardcoded for local UI demonstration only and must be replaced with server-side authentication and password hashing before any production deployment.

| Role                | Username     | Password        |
| :------------------ | :----------- | :-------------- |
| Admin               | `admin`      | `admin123`      |
| Sales               | `sales`      | `sales123`      |
| Accounting          | `accounting` | `accounting123` |
| Credit & Collection | `credit`     | `credit123`     |
| After-Sales         | `aftersales` | `aftersales123` |
| Customer            | `customer`   | `customer123`   |

---

## Known Limitations & Roadmap

- **Placeholder views:** `pages/customer/` and several granular sub-task `.html` files inside the departmental division folders are currently empty stubs reserved for future development.
- **Client-only storage:** Uploaded documents (`IndexedDB`) and records (`localStorage`) are scoped to a single browser profile until migrated to a backend server and MySQL database.
- **Planned backend features** (per `docs/notes.txt`):
  - Server-side authentication with email-based MFA verification
  - MySQL database integration with full CRUD APIs across departments
  - Accounting sales summaries (daily, monthly, yearly) with pie-chart visualizations and local file export
  - Shared document storage and downloads across users

---

## Contact

### LG CHEM Trading and Manufacturing Company

- Address: West Service Road, Alabang, Muntinlupa City, Metro Manila, Philippines
- Email: `lgchemt@gmail.com`
- Phone: `0917 133 3207`
- Facebook: [LG CHEM Trading](https://www.facebook.com/lgchemTrading/)
