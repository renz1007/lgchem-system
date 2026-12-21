<?php

use App\Http\Controllers\Api\Auth\AuthController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Auth, MFA & Admin Accounts Routes (Owner: Bryan Cuellar)
|--------------------------------------------------------------------------
|
| Schemas: 01_user_accounts.sql, 02_users_and_profiles.sql, 03_login_logout_history.sql
| Controllers: App\Http\Controllers\Api\Auth\*
|
| Planned endpoints (see docs/technical/api-contract.md):
| - POST   /api/auth/login
| - POST   /api/auth/register
| - POST   /api/auth/verify-otp
| - POST   /api/auth/logout
| - GET    /api/admin/accounts
| - POST   /api/admin/accounts
| - PATCH  /api/admin/accounts/{id}
| - DELETE /api/admin/accounts/{id}
| - GET    /api/admin/login-history
|
*/

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
});
