# LGChem Trading & Manufacturing — Management System

A web-based business management system and fire safety product storefront for **LGChem Trading and Manufacturing** (Alabang, Muntinlupa City, Metro Manila, Philippines).

The platform brings together a public company website, an e-commerce fire-safety catalog, role-based authentication, an executive admin portal, and dedicated departmental workspaces for **Accounting**, **Sales**, **After-Sales**, and **Credit & Collection**.

> **Project Status:** React + Vite SPA with the unified Dashboard Shell and all 9 portals / 23 consolidated departmental division views live, alongside the Laravel 11 + MySQL 8.0 backend scaffold (`backend/`). The original static HTML/CSS/JS prototype is preserved on the `archive/vanilla-prototype` Git branch.

---

## Features & Route Map

### Public, Storefront, Auth & Customer

- **Company Homepage (`/`)** — Public company landing page (`src/pages/public/home-page.jsx`)
- **Fire Safety Store (`/store`)** — Fire safety product catalog, category filtering, quick-view modal, wishlist, cart drawer, and guided checkout with profile sync and Sales `Pending Price Approval` gate for price overrides (`src/pages/store/store-page.jsx`)
- **Separated Auth (`/login`, `/customer/login`, `/customer/register`)** — Separated internal staff login (`/login`) and customer login/registration (`/customer/login`) with 6-role RBAC routing (`src/pages/auth/login-page.jsx`)
- **Email Verification (`/verify`)** — 6-digit OTP verification UI (`src/pages/auth/verification-page.jsx`)
- **Customer Portal (`/customer`, `/customer/referrals`)** — Order tracking, Quick Order/Refill, payment reference submission, warranties, read-only `My Quotations`, CSV/PDF receipts, and partner referrals (`src/pages/customer/customer-page.jsx`)

### Internal Portals (Unified `<DashboardLayout />`)

Each internal portal shares `<Topbar />`, `<Sidebar />`, `<Footer />`, light/dark theme persistence (`lgchem_theme`), live cross-tab sync (`storage` + `focus`), and central route registration in `src/config/portal-config.js`:

- **Admin (`/admin/*`):** `/admin`, `/admin/attendance`, `/admin/user-accounts`, `/admin/documents`, `/admin/products`, `/admin/id-register`, `/admin/calendar`, `/admin/login-history`, `/admin/activity-history`, `/admin/profile` (plus custom Admin Portal Switcher in `<Topbar />`)
- **Accounting (`/accounting/*`):** Workspace views plus 10 division modules under `operational-divisions/` (5) and `specialized-functions/` (5), including Official LGChem Sales Invoice PDF export for AR
- **Sales (`/sales/*`):** Workspace views plus unified **All Transactions** (`/sales/all`), **Quotations & Direct Sales** (`/sales/quotations`), and **Online & Portal Orders** (`/sales/store-sales`)
- **After-Sales (`/after-sales/*`):** Workspace views plus 4 consolidated service modules under `customer-support/` (`help-desk`) and `technical-service/` (`refilling-repairs`, `installation-training`, `warranties-returns`)
- **Credit & Collection (`/credit-collection/*`):** Workspace views plus 7 consolidated modules under `business-credit/` (3) and `collection-stages/` (4)

---

## Project Structure

All project directories and files follow strict lowercase **`kebab-case`**, while exported React components use `PascalCase`.

```text
lgchem-system/
├── index.html                           # Vite SPA entry point (Font Awesome 6.7.2 + /src/main.jsx)
├── package.json                         # React 19, React Router v7, Vite 6
├── vite.config.js                       # @/ alias -> ./src
├── jsconfig.json                        # Editor autocomplete for @/ imports
├── public/
│   └── images/                          # Static brand & product images (/images/...)
│       ├── brand/
│       └── products/
├── src/
│   ├── main.jsx                         # React root, BrowserRouter, base CSS imports
│   ├── app.jsx                          # Top-level <Routes> tree across all 9 portals
│   ├── config/
│   │   └── portal-config.js             # Central SPA route & sidebar registry
│   ├── hooks/
│   │   └── use-theme.js                 # Light/dark theme hook synced to lgchem_theme
│   ├── services/                        # Backend-ready API/localStorage service adapters
│   ├── utils/
│   │   └── storage-keys.js              # Centralized localStorage/sessionStorage/IndexedDB keys
│   ├── styles/
│   │   ├── variables.css                # Brand color tokens & dark-mode overrides
│   │   ├── reset.css                    # Base reset & global defaults
│   │   ├── components.css               # Shared UI component styles
│   │   ├── layout.css                   # Unified topbar, sidebar, footer & responsive layout
│   │   └── pages/                       # Page-specific CSS modules as views are ported
│   ├── components/
│   │   ├── layout/                      # DashboardLayout, Topbar, Sidebar, Footer
│   │   └── common/                      # Shared UI components (PagePlaceholder, etc.)
│   └── pages/
│       ├── public/                      # Public homepage
│       ├── store/                       # Fire safety storefront & product catalog
│       ├── auth/                        # Login, register, verification
│       ├── customer/                    # Customer portal & referrals
│       ├── shared/                      # Shared Dashboard, Attendance, Documents, Calendar, Profile & Division views
│       ├── admin/                       # Admin portal routes & admin-only modules
│       ├── accounting/                  # Accounting portal routes
│       ├── sales/                       # Sales portal routes
│       ├── after-sales/                 # After-Sales portal routes
│       ├── credit-collection/           # Credit & Collection routes
│       └── not-found-page.jsx           # 404 fallback route
├── backend/                             # PHP 8.2+ / Laravel 11 REST API (Sanctum, modular routes/api/*)
├── database/
│   ├── schemas/                         # MySQL 8.0 table schemas (01_*.sql – 13_vouchers.sql)
│   └── seeds/                           # Sample SQL seed data & Postman collection
├── docs/
│   ├── README.md                        # Documentation index
│   ├── srs/                             # Software Requirements Specification (srs.md v1.1 & srs.pdf)
│   ├── planning/
│   │   └── scrum-plan.md                # Scrum methodology, Sprint 1–4 backlog & Sprint 3 plan
│   ├── technical/
│   │   ├── api-contract.md              # REST API endpoints & SQL/metadata JSON contract
│   │   └── color-palette.md             # Cross-portal color token documentation
│   ├── guides/
│   │   └── user-manual.md               # End-user & staff manual across all portals
│   └── reference/
│       ├── company-profile.md           # Official 2026 company profile, permits & BPS licenses
│       └── warranty-policy.md           # Equipment warranty matrix & After-Sales routing
├── start-dev.ps1                        # Windows PowerShell multi-tab dev launcher
├── AGENTS.md                            # Repository conventions for AI coding agents
└── README.md
```

---

## Architecture & Tech Stack

- **Frontend:** React 19, React Router v7, Vite 6, Vanilla CSS (`src/styles/`)
- **Dashboard Shell:** `<DashboardLayout />`, `<Topbar />`, `<Sidebar />`, `<Footer />` powered by `src/config/portal-config.js`
- **Theming:** Light/dark mode via `body.dark` persisted in `localStorage` (`lgchem_theme`); palette documented in `docs/technical/color-palette.md`
- **Client-Side Persistence:** `localStorage`, `sessionStorage`, and `IndexedDB` (`LG_CHEM_DocumentManagement`), keys defined in `src/utils/storage-keys.js`
- **Icons & Exports:** `lucide-react`, [Font Awesome 6.7.2](https://fontawesome.com/) CDN, `jsPDF` + `jspdf-autotable`, and CSV exports
- **Planned Backend & Database:** **PHP / Laravel** (`backend/`, Sanctum auth + Mail MFA + `Storage`) + **MySQL 8.0** (`database/schemas/*.sql`; see [docs/planning/scrum-plan.md](docs/planning/scrum-plan.md), [docs/technical/api-contract.md](docs/technical/api-contract.md), and [Database Tooling](#database-tooling-mysql-80))

---

## Getting Started

### Prerequisites

- **Node.js** `18+` (tested on Node `24.5.0`)
- **npm** `9+`
- **PHP** `8.2+` (tested on `8.2.12`)
- **Composer** `2.x` (tested on `2.8.10`)
- **MySQL** `8.0+` (tested on `8.0.46`)

### Local Development

```bash
# Install dependencies
npm install

# Start the Vite development server
npm run dev
```

Open `http://localhost:5173/` in your browser.

### Production Build & Preview

```bash
# Build for production (outputs to dist/)
npm run build

# Preview the production build locally
npm run preview
```

### Legacy Vanilla Prototype Archive

The original static HTML/CSS/JS prototype is preserved on the `archive/vanilla-prototype` Git branch:

```bash
git checkout archive/vanilla-prototype
```

### Database Tooling (MySQL 8.0)

Binary installers (`tools/*.msi`, `tools/*.exe`) are excluded from Git via `.gitignore` to keep repository clones fast and within GitHub file size limits. Download the MySQL 8.0 Web Community installer from either source below:

- **Team Shared Google Drive:** `TODO: add shared Google Drive link for mysql-installer-web-community-8.0.46.0.msi`
- **Official MySQL Download:** [MySQL Community Downloads — MySQL Installer for Windows](https://dev.mysql.com/downloads/installer/)

---

## Demo Accounts (Legacy Reference)

> **Security Notice:** Demo credentials in `src/pages/auth/login-page.jsx` are for local UI demonstration only and must be replaced with server-side authentication and password hashing before any production deployment.

| Role                | Username     | Password        |
| :------------------ | :----------- | :-------------- |
| Admin               | `admin`      | `admin123`      |
| Sales               | `sales`      | `sales123`      |
| Accounting          | `accounting` | `accounting123` |
| Credit & Collection | `credit`     | `credit123`     |
| After-Sales         | `aftersales` | `aftersales123` |
| Customer            | `customer`   | `customer123`   |

---

## Contact

### LGChem Trading & Manufacturing

- **Main Office:** Alabang Corporate Center, West Service Road, Cupang, Muntinlupa City — `(02) 8809-4889`
- **Plant Facility:** Bacoor, Cavite — `(02) 8659-2030`
- **Mobile Hotline:** `0917 133 3207`
- **Email:** `sales@lgchem.com.ph` | `lgchemt@gmail.com`
- **Website:** `www.lgchem.com.ph`
- **Facebook:** [LGChem Trading](https://www.facebook.com/lgchemTrading/)
