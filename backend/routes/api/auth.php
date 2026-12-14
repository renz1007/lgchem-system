<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Auth, Admin Accounts & Operational Routes (Owner: Bryan Cuellar)
|--------------------------------------------------------------------------
|
| Schemas: 01_user_accounts.sql – 05_attendance.sql
| Controllers: App\Http\Controllers\Api\Auth\*, App\Http\Controllers\Api\Operations\*
|
| Planned endpoints (see docs/api-contract.md):
| - POST   /api/auth/login
| - POST   /api/auth/register
| - POST   /api/auth/verify-otp
| - POST   /api/auth/logout
| - GET    /api/admin/accounts
| - POST   /api/admin/accounts
| - PATCH  /api/admin/accounts/{id}
| - DELETE /api/admin/accounts/{id}
| - GET    /api/admin/login-history
| - GET/POST/DELETE /api/announcements
| - GET/POST /api/attendance, PATCH /api/attendance/{id}/timeout
|
*/
