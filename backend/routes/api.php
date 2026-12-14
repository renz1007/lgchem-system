<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| LGChem Management System — Modular API Routes
|--------------------------------------------------------------------------
|
| Keep this file minimal to avoid merge conflicts across the backend team.
| Add endpoints inside your assigned modular route file under routes/api/:
|
| - routes/api/auth.php        (Bryan: Auth, MFA, Accounts, History, Announcements, Attendance)
| - routes/api/departments.php (Raymark: Department Records, Products, Calendar, ID Register)
| - routes/api/storage.php     (John Wayne: Documents, Attachments, Product Images, ID Photos)
|
*/

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'service' => 'lgchem-management-api',
        'timestamp' => now()->toIso8601String(),
    ]);
});

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

require __DIR__.'/api/auth.php';
require __DIR__.'/api/departments.php';
require __DIR__.'/api/storage.php';
