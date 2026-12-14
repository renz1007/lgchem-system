<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Laravel Storage File & Media Routes (Owner: John Wayne Landong)
|--------------------------------------------------------------------------
|
| Schemas: 07_documents.sql + media columns on announcements, products, id_register
| Controllers: App\Http\Controllers\Api\Storage\*
|
| Planned endpoints (see docs/api-contract.md):
| - GET    /api/documents/types
| - GET/POST/DELETE /api/documents
| - GET    /api/documents/{id}/download
| - GET    /api/announcements/{id}/attachment
| - GET    /api/products/{id}/image
| - GET    /api/id-register/{employeeId}/photo
|
*/
