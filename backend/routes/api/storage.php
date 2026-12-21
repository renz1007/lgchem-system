<?php

use App\Http\Controllers\Api\Storage\DocumentController;
use App\Http\Controllers\Api\Storage\MediaController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Laravel Storage File & Media Routes (Owner: John Wayne Landong)
|--------------------------------------------------------------------------
|
| Schemas: 07_documents.sql + 12_storage_paths.sql
| Controllers: App\Http\Controllers\Api\Storage\*
|
*/

Route::get('/documents/types', [DocumentController::class, 'types']);
Route::get('/documents', [DocumentController::class, 'index']);
Route::post('/documents', [DocumentController::class, 'store']);
Route::get('/documents/{id}/download', [DocumentController::class, 'download'])
    ->whereNumber('id');
Route::delete('/documents/{id}', [DocumentController::class, 'destroy'])
    ->whereNumber('id');

Route::get('/announcements/{id}/attachment', [MediaController::class, 'announcementAttachment'])
    ->whereNumber('id');
Route::get('/products/{id}/image', [MediaController::class, 'productImage'])
    ->whereNumber('id');
Route::get('/id-register/{employeeId}/photo', [MediaController::class, 'idRegisterPhoto']);
