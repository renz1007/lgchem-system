# LGChem Trading & Manufacturing — Management System

A web-based business management system and fire safety product storefront for **LGChem Trading and Manufacturing** (Alabang, Muntinlupa City, Metro Manila, Philippines).

The platform brings together a public company website, an e-commerce fire-safety catalog, role-based authentication, an executive admin portal, and dedicated departmental workspaces for **Accounting**, **Sales**, **After-Sales**, and **Credit & Collection**.

> **Project Status:** React + Vite SPA scaffolded with the unified Dashboard Shell and complete routing across all 9 portals. Legacy vanilla HTML/CSS/JS views are archived in `_legacy-vanilla/` as read-only references while individual pages are ported into React components.

---

## Features & Route Map

### Public, Storefront, Auth & Customer

- **Company Homepage (`/`)** — Public company landing page (`_legacy-vanilla/index.html`)
- **Fire Safety Store (`/store`)** — Product storefront and shopping cart (`_legacy-vanilla/pages/store/index.html`)
- **Login & Sign-Up (`/login`, `/register`)** — Tabbed login/registration flow (`_legacy-vanilla/pages/auth/login.html`)
- **Email Verification (`/verify`)** — Verification code UI (`_legacy-vanilla/pages/auth/verification.html`)
- **Customer Portal (`/customer`, `/customer/referrals`)** — Planned customer & referral views

### Internal Portals (Unified `<DashboardLayout />`)

Each internal portal shares `<Topbar />`, `<Sidebar />`, `<Footer />`, light/dark theme persistence (`lgchem_theme`), and central route registration in `src/config/portal-config.js`:

- **Admin (`/admin/*`):** `/admin`, `/admin/attendance`, `/admin/access-accounts`, `/admin/documents`, `/admin/id-register`, `/admin/calendar`, `/admin/login-history`, `/admin/profile`
- **Accounting (`/accounting/*`):** Workspace views plus 10 division modules under `operational-divisions/` and `specialized-functions/`
- **Sales (`/sales/*`):** Workspace views plus 10 sub-team modules under `sales-stages/`, `support-operations/`, and `channels-markets/`
- **After-Sales (`/after-sales/*`):** Workspace views plus 8 service modules under `customer-assistance/`, `retention-engagement/`, `returns-exchanges/`, and `technical-warranty/`
- **Credit & Collection (`/credit-collection/*`):** Workspace views plus 9 modules under `business-credit/` and `collection-stages/`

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
│       ├── store/                       # Fire safety storefront
│       ├── auth/                        # Login, register, verification
│       ├── customer/                    # Customer portal
│       ├── admin/                       # Admin portal routes & views
│       ├── accounting/                  # Accounting portal routes & views
│       ├── sales/                       # Sales portal routes & views
│       ├── after-sales/                 # After-Sales portal routes & views
│       ├── credit-collection/           # Credit & Collection routes & views
│       └── not-found-page.jsx           # 404 fallback route
├── _legacy-vanilla/                     # Read-only reference archive of the original static prototype
├── docs/
│   ├── color-palette.md                 # Cross-portal color token documentation
│   └── notes.txt                        # Planned backend & feature notes
├── AGENTS.md                            # Repository conventions for AI coding agents
└── README.md
```

---

## Architecture & Tech Stack

- **Frontend:** React 19, React Router v7, Vite 6, Vanilla CSS (`src/styles/`)
- **Dashboard Shell:** `<DashboardLayout />`, `<Topbar />`, `<Sidebar />`, `<Footer />` powered by `src/config/portal-config.js`
- **Theming:** Light/dark mode via `body.dark` persisted in `localStorage` (`lgchem_theme`); palette documented in `docs/color-palette.md`
- **Client-Side Persistence:** `localStorage`, `sessionStorage`, and `IndexedDB` (`LG_CHEM_DocumentManagement`), keys defined in `src/utils/storage-keys.js`
- **Icons:** [Font Awesome 6.7.2](https://fontawesome.com/) via CDN in `index.html`
- **Planned Database:** MySQL 8.0 (installer hosted externally; see [Database Tooling](#database-tooling-mysql-80))

---

## Getting Started

### Prerequisites

- **Node.js** `18+` (tested on Node `24.5.0`)
- **npm** `9+`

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

### Porting Pages from `_legacy-vanilla/`

1. Locate the legacy HTML/CSS/JS reference under `_legacy-vanilla/pages/` and `_legacy-vanilla/assets/`.
2. Create the React component under `src/pages/<portal>/` using lowercase `kebab-case` filenames.
3. Replace inline base64 images with `/images/...` paths from `public/images/`.
4. Scope any ported CSS in `src/styles/pages/` so it does not collide with `src/styles/layout.css`.
5. Replace the corresponding `<PagePlaceholder />` route element in `src/pages/<portal>/*-routes.jsx` or `src/app.jsx`.

### Database Tooling (MySQL 8.0)

Binary installers (`tools/*.msi`, `tools/*.exe`) are excluded from Git via `.gitignore` to keep repository clones fast and within GitHub file size limits. Download the MySQL 8.0 Web Community installer from either source below:

- **Team Shared Google Drive:** `TODO: add shared Google Drive link for mysql-installer-web-community-8.0.46.0.msi`
- **Official MySQL Download:** [MySQL Community Downloads — MySQL Installer for Windows](https://dev.mysql.com/downloads/installer/)

---

## Demo Accounts (Legacy Reference)

> **Security Notice:** Demo credentials in `_legacy-vanilla/assets/js/pages/auth-login.js` are for local UI demonstration only and must be replaced with server-side authentication and password hashing before any production deployment.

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

- Address: West Service Road, Alabang, Muntinlupa City, Metro Manila, Philippines
- Email: `lgchemt@gmail.com`
- Phone: `0917 133 3207`
- Facebook: [LGChem Trading](https://www.facebook.com/lgchemTrading/)
