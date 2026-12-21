<?php

use App\Http\Controllers\Api\Departments\DepartmentRecordController;
use App\Http\Controllers\Api\Departments\ProductController;
use App\Services\Departments\DepartmentRecordService;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Department Records & Products Routes (Owner: Raymark Oronan)
|--------------------------------------------------------------------------
|
| Schemas: 09_products.sql, 10_department_records.sql
| Controllers: App\Http\Controllers\Api\Departments\*
|
*/

Route::prefix('departments/{portalKey}')
    ->whereIn('portalKey', DepartmentRecordService::VALID_PORTALS)
    ->group(function () {
        Route::get('/records', [DepartmentRecordController::class, 'index']);
        Route::post('/records', [DepartmentRecordController::class, 'store']);
        Route::patch('/records/{id}', [DepartmentRecordController::class, 'update']);
        Route::delete('/records/{id}', [DepartmentRecordController::class, 'destroy']);
    });

Route::prefix('products')->group(function () {
    Route::get('/', [ProductController::class, 'index']);
    Route::post('/', [ProductController::class, 'store']);
    Route::patch('/{id}', [ProductController::class, 'update']);
    Route::delete('/{id}', [ProductController::class, 'destroy']);
});
