# LGChem Management System — Laravel Backend API

PHP 8.2+ / Laravel 11 REST API backed by **MySQL 8.0** (`lgchem_management`) and **Laravel Sanctum**, implementing the contract in `../docs/technical/api-contract.md`.

## Folder Structure & 4-Member Ownership (Zero Overlap)

To avoid merge conflicts, keep your work inside your assigned route, controller, request, and service folders. Do **not** edit `routes/api.php` directly — add endpoints to your modular route file under `routes/api/`.

| Member                     | Branch                         | Route File                   | Schemas                |
| :------------------------- | :----------------------------- | :--------------------------- | :--------------------- |
| **Bryan Cuellar**          | `feat/laravel-backend-api`     | `routes/api/auth.php`        | `01`–`03`              |
| **Terrence John Manlapaz** | `feat/backend-operations`      | `routes/api/operations.php`  | `04`, `05`, `06`, `08` |
| **Raymark Oronan**         | `feat/backend-department-crud` | `routes/api/departments.php` | `09`, `10`             |
| **John Wayne Landong**     | `feat/api-storage-prep`        | `routes/api/storage.php`     | `07` + Media Storage   |

### Owned Folders

- **Bryan Cuellar:** `Api/Auth/`, `Requests/Auth/`, `Services/Auth/` (Sanctum Auth, Email MFA, Admin Accounts, Login History)
- **Terrence John Manlapaz:** `Api/Operations/`, `Requests/Operations/`, `Services/Operations/` (Announcements, Attendance, Calendar, ID Register)
- **Raymark Oronan:** `Api/Departments/`, `Requests/Departments/`, `Services/Departments/` (Department Records, Products)
- **John Wayne Landong:** `Api/Storage/`, `Requests/Storage/`, `Services/Storage/` (Documents, Attachments, Product Images, ID Photos)

## Prerequisites

- **PHP:** `8.2+` (tested on `8.2.12`)
- **Composer:** `2.x` (tested on `2.8.10`)
- **Laravel:** `11.x` + **Laravel Sanctum** `4.x`
- **MySQL:** `8.0+` (tested on `8.0.46`)

## Local Setup

1. **Install PHP dependencies:**

    ```powershell
    cd backend
    $env:COMPOSER = $null # only needed if Windows has COMPOSER set to a directory
    composer install
    ```

2. **Configure `.env` for MySQL 8.0:**

    ```powershell
    copy .env.example .env
    php artisan key:generate
    ```

    Update `DB_USERNAME` and `DB_PASSWORD` in `backend/.env` to match your local MySQL 8.0 instance.

3. **Start MySQL 8.0 and import schemas:**

    Import `database/schemas/01_user_accounts.sql` through `12_storage_paths.sql` (including `11_activity_logs.sql` and `11_customer_orders.sql`) into `lgchem_management`, then run Sanctum's migration:

    ```powershell
    php artisan migrate
    ```

4. **Start the Laravel API server:**

    ```powershell
    php artisan serve --port=8000
    ```

5. **Connect the React SPA:**

    In the repo root, copy `.env.example` to `.env.local` and set:

    ```env
    VITE_API_BASE_URL=http://localhost:8000
    ```

    Verify the health check at `http://localhost:8000/api/health`.
