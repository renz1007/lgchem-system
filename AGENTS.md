# AGENTS.md

Instructions and repository conventions for AI coding agents working in **LGChem Trading & Manufacturing — Management System**.

## Project Overview

This repository is a **React + Vite single-page application** (React 19, React Router v7, Vite 6, JavaScript `.jsx`/`.js`, Vanilla CSS) migrated from the original vanilla HTML/CSS/JS prototype (preserved on the `archive/vanilla-prototype` Git branch).

- **SPA entry point:** `index.html` (loads Font Awesome `6.7.2` CDN and `/src/main.jsx`)
- **Application root:** `src/main.jsx` and `src/app.jsx`
- **Portal navigation config:** `src/config/portal-config.js`
- **Dashboard shell components:** `src/components/layout/` (`dashboard-layout.jsx`, `topbar.jsx`, `sidebar.jsx`, `footer.jsx`)
- **Shared hooks & utilities:** `src/hooks/use-theme.js`, `src/utils/storage-keys.js`
- **Shared stylesheets:** `src/styles/` (`variables.css`, `reset.css`, `components.css`, `layout.css`, and `pages/` for route-specific styles)
- **Portal pages & route modules:** `src/pages/` (`public/`, `store/`, `auth/`, `customer/`, `shared/`, `admin/`, `accounting/`, `sales/`, `after-sales/`, `credit-collection/`, `not-found-page.jsx`)
- **Static images:** `public/images/brand/`, `public/images/products/` (referenced via `/images/...`)
- **Legacy reference archive:** preserved on the `archive/vanilla-prototype` Git branch (removed from this working tree)
- **Docs:** `docs/planning/scrum-plan.md`, `docs/technical/api-contract.md`, `docs/technical/color-palette.md` (see `docs/README.md`)

## Architecture & Editing Rules

### 1. React + Vite Architecture & Dashboard Shell

- **Language & Styling:** Use standard JavaScript (`.jsx` / `.js`) and Vanilla CSS under `src/styles/`. Do not introduce TypeScript, CSS frameworks, or extra UI component libraries unless explicitly requested.
- **Path Alias:** Use `@/` (configured in `vite.config.js` and `jsconfig.json`) for imports from `src/` (for example, `import { useTheme } from '@/hooks/use-theme'`).
- **Unified Dashboard Shell:** All internal portal routes (`/admin/*`, `/accounting/*`, `/sales/*`, `/after-sales/*`, `/credit-collection/*`) are wrapped in `<DashboardLayout portalKey="..." />` (`src/components/layout/dashboard-layout.jsx`), which composes `<Topbar />`, `<Sidebar />`, `<Outlet />`, and `<Footer />`.
- **Single Source of Truth for Navigation:** Register new workspace links or division routes in `src/config/portal-config.js` (`PORTALS`). Do not hardcode sidebar navigation links inside individual page components.
- **CSS Collision Prevention:** Base styles are imported in `src/main.jsx` in strict order (`variables.css`, `reset.css`, `components.css`, `layout.css`). Scope route-specific stylesheets under `src/styles/pages/` so they do not override global shell classes (`.topbar`, `.sidebar`, `.main`, `.footer`).
- **Legacy Reference Archive (`archive/vanilla-prototype` branch):** The original static HTML/CSS/JS prototype is preserved on the `archive/vanilla-prototype` Git branch for historical reference. All active images are served from `public/images/` via `/images/...` paths.

### 2. Paths, Naming & Links

- **Naming convention:** Use strict lowercase **`kebab-case`** (`a-z`, `0-9`, `-`) for all directories, `.jsx`/`.js` files, CSS files, and asset filenames. Exported React components use `PascalCase` (for example, `src/components/layout/dashboard-layout.jsx` exports `DashboardLayout`).
- **SPA Routing:** Use React Router `<Link>`, `<NavLink>`, and `useNavigate()` with clean SPA routes (`/store`, `/login`, `/admin`, `/accounting/operational-divisions/accounts-receivable`). Never use `.html` links or local filesystem paths (`C:/...`, `file:///...`).
- **Static Assets:** Reference images in `public/images/` with root-relative URLs (`/images/brand/...`, `/images/products/...`).

### Cross-Site Navigation & Tab-Opening Matrix

Standardized tab behavior across the three interconnected surfaces (with `STORAGE_KEYS.ACTIVE_SESSION` + `storage` events keeping auth, cart, and orders synced across same-origin tabs):

| Source Surface | Target Link | Tab Behavior | Rationale |
| :--- | :--- | :--- | :--- |
| **Company Website (`/`)** | `My Portal`, `Products` (`/store`) | **Same tab** (`<Link>`) | Visitors transition cleanly from marketing into login or shopping |
| **Customer Portal (`/customer*`)** | `Overview`, `Referrals`, `Company Site` (`/`) | **Same tab** (`<Link>`) | Direct navigation (guards open inline drawers before leaving to `/`) |
| **Customer Portal (`/customer*`)** | `Store (N)`, `Browse Equipment`, `+ New Order in Store` | **New tab** (`target="_blank" rel="noopener noreferrer"` + `ExternalLink`) | Preserves active order/service drawers while shopping |
| **Storefront (`/store`)** | `Company Site` (`/`), `My Account & Purchases` (`/customer`) | **Same tab** (`<Link>`) | Prevents duplicate portal tabs when returning from shopping |

### 3. Shared Browser Storage Contracts

Preserve all existing browser storage keys (centralized in `src/utils/storage-keys.js`) so client-side data stays compatible across the migration:

- **Theme (`localStorage`):** `lgchem_theme` (`'true'` / `'false'`, toggles `body.dark` via `useTheme`)
- **Auth & Sessions (`localStorage` / `sessionStorage`):** `lgchem_accounts`, `lgchem_user_accounts`, `lgchem_current_user`, `lgchem_active_session`, `lgchem_login_logout_history`
- **Storefront (`localStorage`):** `lgchem_customer_accounts_v1`, `lgchem_customer_session_v1`, `lgchem_store_cart_v1`
- **Operational Data (`localStorage`):** `lgchem_company_announcements`, `lgchem_attendance_records`, `lgchem_calendar_records`, `lgchem_id_register`, `lgchem_admin_profile`
- **Documents (`IndexedDB`):** database `LG_CHEM_DocumentManagement`, object store `documents`

### 4. UI & Design Conventions

- **Brand palette & tokens:** Follow `docs/technical/color-palette.md` and `src/styles/variables.css` — cherry red primary (`#D20A2E`), deep crimson accents (`#8F071F`, `#A30824`, `#790817`), pale rose surfaces (`#FBE1E7`, `#FFF4F6`). Reserve cherry red for brand themes and urgent/error states; use semantic feedback tokens (`--color-success*`, `--color-warning*`, `--color-info*`, `--color-danger*`) for status pills, notices, and KPIs.
- **Dark mode:** Support `body.dark` CSS variable overrides and sync theme state through `src/hooks/use-theme.js` (`lgchem_theme`).
- **Icons & PDF/Barcode packages:** `lucide-react`, Font Awesome `6.7.2` (CDN in `index.html`), `jspdf`, `jspdf-autotable`, and `jsbarcode` are installed and ready for portal views and exports.

### 5. Security & Planned Backend

- Demo login credentials in `src/pages/auth/login-page.jsx` are **local demo fixtures only**. Never treat client-side `localStorage` auth as production-safe, and never commit real credentials, API keys, or secrets.
- Planned backend goals (see `docs/planning/scrum-plan.md` and `docs/technical/api-contract.md`): **PHP / Laravel** REST API (`backend/`) with **MySQL 8.0** (`database/schemas/*.sql`), **Laravel Sanctum** authentication + email MFA via Laravel Mail, and shared file upload/download via Laravel `Storage`.
- **No binary installers in Git:** `tools/*.msi` and `tools/*.exe` are gitignored. Host installers externally instead of committing them.

## Git Workflow: Branch & Commit Conventions

### Branch Naming

Use lowercase **`kebab-case`** prefixed by a standard type:

```text
<type>/<short-kebab-description>
```

- `feat/` — New features or ported pages (e.g., `feat/react-vite-migration`, `feat/port-admin-dashboard`)
- `fix/` — Bug fixes (e.g., `fix/sidebar-mobile-drawer`)
- `refactor/` — Structural or code cleanups with no behavior change
- `style/` — Visual, CSS, or responsive layout updates
- `docs/` — Documentation updates only
- `chore/` — Maintenance, tooling, or config updates
- `hotfix/` — Urgent production fixes branched directly from `main`

- **Never push directly to `dev` or `main`:** Always create a dedicated branch for specific major features (e.g., `feat/<major-feature>`) from `dev` before developing, and keep `main` and `dev` clean by integrating work through feature branches rather than pushing directly.

### Commit Messages (Conventional Commits)

Follow the [Conventional Commits](https://www.conventionalcommits.org/) format:

```text
<type>(<optional-scope>): <short imperative summary>
```

- **Types:** `feat`, `fix`, `refactor`, `style`, `docs`, `chore`, `perf`, `test`
- **Optional scope:** Portal or area in `kebab-case` (e.g., `store`, `auth`, `admin`, `accounting`, `sales`, `after-sales`, `credit-collection`, `shell`)
- **Formatting rules:**
  - Use lowercase imperative mood (`add`, `fix`, `move`, `update`—not `added` or `fixed`).
  - Keep the subject line under 72 characters with no trailing period.
  - Keep commits atomic (one logical change per commit).
  - **Never stage or commit unprompted:** Do not run `git add` or `git commit` unless the user explicitly asks you to stage or commit changes.

## Local Development & Verification

1. Install dependencies:

   ```bash
   npm install
   ```

2. Run the Vite dev server:

   ```bash
   npm run dev
   ```

3. Run a production build check before committing:

   ```bash
   npm run build
   ```

4. Verify in the browser:
   - Zero console errors or failed network requests
   - `<DashboardLayout />` shell mounting (`<Topbar />`, `<Sidebar />`, `<Footer />`) and active `<NavLink>` highlighting
   - Auto-opening `<details class="nav-dropdown">` division groups on nested routes
   - Light/dark theme toggle persistence (`lgchem_theme` and `body.dark`)
   - Responsive layout on desktop and mobile widths (`<= 900px`)
   - Storage read/write behavior (`localStorage`, `sessionStorage`, `IndexedDB`)

## Documentation & Markdown Standards

- Keep Markdown files (`README.md`, `AGENTS.md`, `docs/*.md`) compliant with `markdownlint`:
  - No inline HTML (avoid `<br>` inside Markdown tables—use subheadings and lists instead).
  - No trailing spaces; end every file with a single trailing newline.
  - Keep tables compact and properly aligned with blank lines around headings, lists, code blocks, and tables.
- Do not commit binary installers under `tools/` (`*.msi`, `*.exe`) or modify binary image contents under `public/images/`.
