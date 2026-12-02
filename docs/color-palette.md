# LG CHEM Management System — Color Palette Documentation

Reference of the current CSS color tokens across all pages in the repository, plus the recommended unified token set for `assets/styles/variables.css`.

---

## 1. Core Brand Palette

| Role | Hex | Usage |
| :--- | :--- | :--- |
| Primary Brand (Cherry Red) | `#D20A2E` | Topbars, primary buttons, active nav states, brand accents across all portals |
| Deep Crimson (Hover / Emphasis) | `#A30824` | Dashboard accents, hover states (variants: `#A80725`, `#9F071F`, `#8F071F`, `#790817`) |
| Accent Gold | `#E6B94F` | Public homepage highlights (storefront: `#F6C94B`, verification: `#E9BD57`, login soft pink-gold: `#FFB8C5`) |
| Pale Rose Surface | `#FBE1E7` | Highlighted panels, badges, active nav backgrounds (variant: `#FBE4E9`) |
| Page Canvas (Rose Tint) | `#FFF4F6` | Main dashboard background (secondary admin pages: `#F7F0F2`, homepage: `#FFFAFA`) |
| Card Surface | `#FFFFFF` | Cards, modals, sidebar, forms |

---

## 2. Public & Authentication Pages

### Public Homepage (`index.html`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--cherry` | `#D20A2E` | Primary brand red |
| `--deep` | `#790817` | Deep crimson accent |
| `--dark` | `#26070D` | Dark hero / footer background |
| `--gold` | `#E6B94F` | Gold highlight accent |
| `--ink` | `#252126` | Primary text |
| `--muted` | `#6E6669` | Secondary text |
| `--paper` | `#FFFAFA` | Page background |
| `--white` | `#FFFFFF` | Card / surface |
| `--shadow` | `0 18px 45px rgba(58, 8, 18, 0.13)` | Elevated card shadow |

### Fire Safety Storefront (`pages/store/index.html`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--red` | `#D20A2E` | Primary brand red |
| `--red-dark` | `#A90825` | Hover / deep red |
| `--gold` | `#F6C94B` | Promo / badge accent |
| `--ink` | `#242424` | Primary text |
| `--muted` | `#777777` | Secondary text |
| `--line` | `#EEEEEE` | Dividers / borders |
| `--bg` | `#F5F5F5` | Storefront canvas |

### Login & Sign-Up (`pages/auth/login.html`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--primary` | `#D20A2E` | Primary brand red |
| `--primary2` | `#A80725` | Deep crimson |
| `--gold` | `#FFB8C5` | Soft rose highlight |
| `--ink` | `#24191C` | Primary text |
| `--muted` | `#75666A` | Secondary text |
| `--paper` | `#FFF0F3` | Page canvas |
| `--line` | `#F2C8D1` | Input / card borders |
| `--danger` | `#B42318` | Validation / error text |

### Verification (`pages/auth/verification.html`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--cherry` | `#D20A2E` | Primary brand red |
| `--cherry-dark` | `#9F071F` | Deep crimson |
| `--gold` | `#E9BD57` | Gold accent |
| `--ink` | `#24242A` | Primary text |
| `--muted` | `#777781` | Secondary text |
| `--line` | `#E8E8ED` | Borders |
| `--surface` | `#FFFFFF` | Card surface |
| `--soft` | `#FFF4F5` | Soft rose surface |
| `--shadow` | `0 24px 70px rgba(65, 12, 24, 0.14)` | Card shadow |

---

## 3. Internal Dashboard Portals

Applies to `pages/admin/index.html`, `pages/accounting/`, `pages/sales/`, `pages/after-sales/`, and `pages/credit-collection/` (plus their nested division views).

### Light & Dark Mode Tokens (Main Dashboards)

| Current Token | Light Mode (`:root`) | Dark Mode (`body.dark`) | Role |
| :--- | :--- | :--- | :--- |
| `--green` *(legacy name)* | `#D20A2E` | `#B80A29` | Primary brand red |
| `--deep` | `#A30824` | `#FFC1D0` | Secondary / emphasis accent |
| `--mint` *(legacy name)* | `#FBE1E7` | `#351820` | Soft tinted surface |
| `--page` | `#FFF4F6` | `#170B10` | Page background |
| `--card` | `#FFFFFF` | `#29151B` | Card / panel surface |
| `--ink` | `#3D1721` | `#FFF0F3` | Primary text |
| `--muted` | `#8C6872` | `#D9A8B4` | Secondary text |
| `--line` | `#F0C5D0` | `#56303A` | Borders / dividers |
| `--shadow` | `0 3px 12px rgba(74, 0, 0, 0.10)` | `0 3px 12px rgba(74, 0, 0, 0.10)` | Panel elevation |

### Secondary Admin Utility Views

`attendance.html`, `access-accounts.html`, `id-register.html`, `profile.html`, `documents.html`, and `login-history.html` use slight variants of the rose-tinted palette:

| Role | Light Variants | Dark Variants |
| :--- | :--- | :--- |
| Primary | `#D20A2E` | `#D20A2E` |
| Deep Accent | `#A80725`, `#8F071F` | — |
| Soft Surface (`--mint` / `--pale`) | `#FBE4E9` | `#2C1820`, `#321B23`, `#3B2029` |
| Page Canvas (`--page`) | `#F7F0F2` | `#151C19`, `#171316`, `#151216` |
| Card Surface (`--card`) | `#FFFFFF` | `#24191D`, `#251B20` |
| Primary Text (`--ink`) | `#3A2028` | `#E9F0EC`, `#F2E8EB`, `#F0E8EB` |
| Muted Text (`--muted`) | `#718078`, `#806B71`, `#806C72`, `#806D73` | `#AAB7AF`, `#BBAAB0`, `#B9A8AE`, `#B9A9AE` |
| Borders (`--line`) | `#EAD5DA` | `#4B3038`, `#50323C` |

---

## 4. Known Inconsistencies to Clean Up in CSS Refactor

1. **Legacy green palette on 3 Calendar pages:**
   - `pages/admin/calendar.html`, `pages/accounting/calendar.html`, and `pages/after-sales/calendar.html` still use an older green palette (`#075C3B` primary, `#043B2B` deep, `#DCEBE2` mint, `#EDF2EE` page, `#20352A` ink; dark mode `#168052` / `#B5DFC8`).
   - Meanwhile, `pages/sales/calendar.html` and `pages/credit-collection/calendar.html` already use the standard LG CHEM Cherry Red palette (`#D20A2E` / `#A30824`).
2. **Misleading CSS variable names:**
   - Most dashboards still name the cherry red primary `--green` and pale rose surface `--mint`, while `documents.html` and `login-history.html` use `--red` and `--pale`, and `index.html` uses `--cherry`.
3. **Recommended unified tokens for `assets/styles/variables.css`:**
   - `--color-primary` (`#D20A2E` / dark `#B80A29`)
   - `--color-primary-dark` (`#A30824` / dark `#FFC1D0`)
   - `--color-accent-gold` (`#E6B94F`)
   - `--color-surface-tint` (`#FBE1E7` / dark `#351820`)
   - `--color-bg-page` (`#FFF4F6` / dark `#170B10`)
   - `--color-bg-card` (`#FFFFFF` / dark `#29151B`)
   - `--color-text-primary` (`#3D1721` / dark `#FFF0F3`)
   - `--color-text-muted` (`#8C6872` / dark `#D9A8B4`)
   - `--color-border` (`#F0C5D0` / dark `#56303A`)
   - `--color-danger` (`#B42318`)
