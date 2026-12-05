# AGENTS.md

Instructions and repository conventions for AI coding agents working in **LG CHEM Trading & Manufacturing — Management System**.

## Project Overview

This repository is currently a **static client-side web prototype** (vanilla HTML5, CSS3, ES6+ JavaScript) with no build step, package manager, or backend server yet.

- **Root entry point:** `index.html` (public company homepage)
- **Storefront:** `pages/store/index.html`
- **Auth pages:** `pages/auth/login.html`, `pages/auth/verification.html`
- **Admin portal:** `pages/admin/` (8 views: `index.html`, `attendance.html`, `access-accounts.html`, `documents.html`, `id-register.html`, `login-history.html`, `calendar.html`, `profile.html`)
- **Department portals:** `pages/accounting/`, `pages/sales/`, `pages/after-sales/`, `pages/credit-collection/`
- **Customer portal:** `pages/customer/` (currently empty stubs: `index.html`, `referrals.html`)
- **Stylesheets:** `assets/styles/` (`reset.css`, `variables.css`, `layout.css`, `components.css`, and page styles under `assets/styles/pages/`)
- **JavaScript:** `assets/js/` (`components/portal-config.js`, `components/dashboard-shell.js`, page modules under `assets/js/pages/`, shared helpers under `assets/js/utils/`)
- **Static images:** `assets/images/brand/`, `assets/images/products/`
- **Docs:** `docs/notes.txt`, `docs/color-palette.md`

## Architecture & Editing Rules

### 1. Extracted Styles, Scripts & OOP Dashboard Shell

- **No inline `<style>` or `<script>` blocks:** Keep CSS under `assets/styles/` and JavaScript under `assets/js/`. Do not revert pages back to monolithic inline HTML files.
- **Unified Dashboard Shell (OOP):** All internal portal views (`admin`, `accounting`, `sales`, `after-sales`, `credit-collection`) share a synchronously mounted shell powered by `assets/js/components/portal-config.js` and `assets/js/components/dashboard-shell.js` (`PathResolver`, `BaseComponent`, `TopbarComponent`, `SidebarComponent`, `FooterComponent`, `DashboardShell`).
  - Declare portal metadata on `<body>`: `data-portal="<portal-key>"` and `data-page="<repo-relative-path>"` (for example, `data-portal="accounting" data-page="pages/accounting/index.html"`).
  - Include mount targets `<div data-shell="topbar"></div>`, `<div data-shell="sidebar"></div>`, and `<div data-shell="footer"></div>` instead of duplicating topbar, sidebar, or footer HTML.
  - Register new routes, workspace links, or division menu items in `assets/js/components/portal-config.js` (`PortalConfig.PORTALS`)—do not hardcode sidebar nav links inside individual HTML pages.
- **Stylesheet load order (internal portals):** Load Font Awesome, then the page stylesheet (`assets/styles/pages/<page>.css`), then `assets/styles/layout.css` **last** so the authoritative shell layout, dark mode, and responsive breakpoints stay pixel-identical across views.
- **Script load order (internal portals):** Load in order at the bottom of `<body>`:
  1. `assets/js/components/portal-config.js`
  2. `assets/js/components/dashboard-shell.js`
  3. `assets/js/pages/<page>.js`
- **Large embedded base64 data URIs:** Several files (`index.html`, `pages/store/index.html`, `pages/auth/login.html`, `pages/auth/verification.html`, `assets/styles/pages/homepage.css`, `assets/styles/pages/auth-login.css`, `assets/js/pages/id-register.js`) still contain large base64 image strings (300–650 KB). Read targeted line ranges rather than dumping full files, and do not corrupt `data:image/...` strings.
- **0-byte placeholders:** Many granular sub-task `.html` files inside department sub-folders and `pages/customer/` are **0-byte stubs**. Always check file size/content before assuming a page is implemented.
- Place new shared utilities under `assets/js/utils/`, reusable UI components under `assets/js/components/`, and shared design tokens/components under `assets/styles/variables.css` and `assets/styles/components.css`.

### 2. Paths, Naming & Links

- **Naming convention:** Use strict lowercase **`kebab-case`** (`a-z`, `0-9`, `-`) for all directories, HTML views, CSS/JS modules, and asset filenames. Avoid spaces, underscores, uppercase letters, ampersands (`&`), parentheses, commas, or non-ASCII characters.
- **Standard workspace filenames:** Every internal portal (`pages/admin/`, `pages/accounting/`, `pages/sales/`, `pages/after-sales/`, `pages/credit-collection/`) uses `index.html`, `attendance.html`, `documents.html`, `calendar.html`, and `profile.html`, and every division sub-module directory uses `index.html` as its main view.
- **Use relative paths** for all links, redirects, CSS `url()`, and JS asset references (note `PathResolver` in `dashboard-shell.js` resolves repo-relative routes from `portal-config.js` automatically). Never introduce absolute local filesystem paths (`C:/...`, `file:///...`).
- **Keep cross-file links synced:** When adding or renaming any file, update `assets/js/components/portal-config.js` and every relative reference across `index.html`, `pages/`, `assets/`, and `README.md`.

### 3. Shared Browser Storage Contracts

Data is shared across pages via browser storage. Preserve existing key and database names so portals stay interoperable:

- **Theme (`localStorage`):** `lgchem_theme` (toggles `body.dark`)
- **Auth & Sessions (`localStorage` / `sessionStorage`):** `lgchem_accounts`, `lgchem_user_accounts`, `lgchem_current_user`, `lgchem_active_session`, `lgchem_login_logout_history`
- **Storefront (`localStorage`):** `lgchem_customer_accounts_v1`, `lgchem_customer_session_v1`, `lgchem_store_cart_v1`
- **Operational Data (`localStorage`):** `lgchem_company_announcements`, `lgchem_attendance_records`, `lgchem_calendar_records`, `lgchem_id_register`, `lgchem_admin_profile`
- **Documents (`IndexedDB`):** database `LG_CHEM_DocumentManagement`, object store `documents`

### 4. UI & Design Conventions

- **Brand palette & tokens:** Follow `docs/color-palette.md` and `assets/styles/variables.css` — cherry red primary (`#D20A2E`), deep crimson accents (`#8F071F`, `#A30824`, `#790817`), pale rose surfaces (`#FBE1E7`, `#FFF4F6`).
- **Dark mode:** Support `body.dark` CSS variable overrides and read/write `lgchem_theme` on every dashboard page.
- **Dashboard shell:** Internal views share the `dashboard-shell.js` + `assets/styles/layout.css` fixed topbar, collapsible left sidebar (workspace nav + `<details class="nav-dropdown">` division menus), footer, main content panel, and right utility rail (Date card, Open-Meteo Alabang weather, Google Maps embed, `rss2json` Fire News, company contacts).
- **Approved CDN libraries already in use:**
  - Font Awesome `6.7.2`
  - jsPDF `2.5.2` + jsPDF-AutoTable `3.8.4`
  - JsBarcode `3.11.6`
- Avoid introducing frameworks, bundlers, or external build pipelines unless the user explicitly requests a migration.

### 5. Security & Planned Backend

- Current login credentials in `assets/js/pages/auth-login.js` (used by `pages/auth/login.html`) are **local demo fixtures only**. Never treat client-side `localStorage` auth as production-safe, and never commit real credentials, API keys, or secrets.
- Planned backend goals (see `docs/notes.txt`): MySQL 8.0 database with CRUD APIs, server-side authentication with email MFA verification, shared file upload/download, and Accounting sales summary charts (daily/monthly/yearly).
- **No binary installers in Git:** `tools/*.msi` and `tools/*.exe` are gitignored. Host installers externally (shared Google Drive or official vendor download links) instead of committing them to the repository.

## Git Workflow: Branch & Commit Conventions

### Branch Naming

Use lowercase **`kebab-case`** prefixed by a standard type:

```text
<type>/<short-kebab-description>
```

- `feat/` — New features or pages (e.g., `feat/accounting-sales-charts`, `feat/customer-portal`)
- `fix/` — Bug fixes (e.g., `fix/sales-sidebar-layout`, `fix/login-redirect-paths`)
- `refactor/` — Structural or code cleanups with no behavior change (e.g., `refactor/oop-architecture`)
- `style/` — Visual, CSS, or responsive layout updates (e.g., `style/dark-mode-tables`)
- `docs/` — Documentation updates only (e.g., `docs/update-readme`)
- `chore/` — Maintenance, tooling, or config updates (e.g., `chore/update-gitignore`)
- `hotfix/` — Urgent production fixes branched directly from `main`

Keep `main` clean and deployable—develop changes on a dedicated branch rather than committing unfinished work directly to `main`.

### Commit Messages (Conventional Commits)

Follow the [Conventional Commits](https://www.conventionalcommits.org/) format:

```text
<type>(<optional-scope>): <short imperative summary>
```

- **Types:** `feat`, `fix`, `refactor`, `style`, `docs`, `chore`, `perf`, `test`
- **Optional scope:** Portal or area in `kebab-case` (e.g., `store`, `auth`, `admin`, `accounting`, `sales`, `after-sales`, `credit-collection`, `assets`)
- **Formatting rules:**
  - Use lowercase imperative mood (`add`, `fix`, `move`, `update`—not `added` or `fixed`).
  - Keep the subject line under 72 characters with no trailing period.
  - Keep commits atomic (one logical change per commit).

Examples:

```text
feat(accounting): add monthly sales summary chart
fix(sales): close sidebar nav tags before main container
refactor: extract CSS and JS and unify OOP dashboard shell
docs: update AGENTS.md and README.md for OOP shell architecture
```

## Local Preview & Verification

No build or test runner is configured yet. Verify HTML/CSS/JS edits by:

1. Serving the workspace locally:

   ```bash
   python -m http.server 8000
   ```

2. Opening `http://localhost:8000/` and modified pages over `http://localhost:8000/pages/...` and checking:
   - Browser console for zero JS errors or 404s
   - OOP shell mounting (`topbar`, `sidebar`, `footer`) and active link highlighting
   - Relative navigation links and sidebar dropdowns
   - Light/dark theme toggle persistence (`lgchem_theme`)
   - Responsive layout on desktop and mobile widths
   - Storage read/write behavior (`localStorage`, `sessionStorage`, `IndexedDB`)

## Documentation & Markdown Standards

- Keep Markdown files (`README.md`, `AGENTS.md`, `docs/*.md`) compliant with `markdownlint`:
  - No inline HTML (avoid `<br>` inside Markdown tables—use subheadings and lists instead).
  - No trailing spaces; end every file with a single trailing newline.
  - Keep tables compact and properly aligned with blank lines around headings, lists, code blocks, and tables.
- Do not commit binary installers under `tools/` (`*.msi`, `*.exe`) or modify binary image contents under `assets/images/`.
