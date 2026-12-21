# Contributing Guidelines

Follow these branch, commit, and Pull Request conventions when contributing to **LGChem Trading & Manufacturing — Management System**.

## Branch Naming

Always branch from the latest `dev` (except `hotfix/*`, which branches from `main`). Use lowercase **`kebab-case`**:

```text
<type>/<short-kebab-description>
```

| Prefix | Purpose |
| :--- | :--- |
| `feat/` | New features or portal modules (e.g., `feat/sales-quotations`) |
| `fix/` | Bug fixes (e.g., `fix/sidebar-mobile-drawer`) |
| `refactor/` | Structural or code cleanups with no behavior change |
| `style/` | Visual, CSS, or responsive layout updates |
| `docs/` | Documentation updates only (e.g., `docs/pre-release-sync`) |
| `chore/` | Maintenance, tooling, or config updates |
| `hotfix/` | Urgent production fixes branched directly from `main` |

- Never push directly to `dev` or `main` — always merge through Pull Requests.

## Commit Messages & PR Titles

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<scope>): <short imperative summary>
```

- **Types:** `feat`, `fix`, `refactor`, `style`, `docs`, `chore`, `perf`, `test`
- **Scope:** Portal or area in `kebab-case` (`store`, `auth`, `admin`, `accounting`, `sales`, `after-sales`, `credit-collection`, `shell`, `srs`). For multi-area changes, use a broad scope such as `portals`, `system`, or `release`.
- **Formatting rules:**
  - Use lowercase imperative mood (`add`, `fix`, `update` — not `added` or `fixed`).
  - Keep the subject line under 72 characters with no trailing period.
  - Keep commits atomic (one logical change per commit).

## Before Opening or Merging a PR

1. Pull the latest `dev` into your feature branch (`git fetch origin` then `git merge origin/dev`).
2. Run `npm run build` and confirm **0 errors and 0 warnings**.
3. Verify in the browser: zero console errors, Light & Dark mode (`body.dark`), and responsive layout (`<= 900px`).
4. Fill out [.github/pull_request_template.md](./pull_request_template.md) and assign reviewers on GitHub.
