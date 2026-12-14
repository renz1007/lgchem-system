<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Department Records & Products Routes (Owner: Raymark Oronan)
|--------------------------------------------------------------------------
|
| Schemas: 09_products.sql, 10_department_records.sql
| Controllers: App\Http\Controllers\Api\Departments\*
|
| Planned endpoints (see docs/api-contract.md):
| - GET                    /api/departments/{portalKey}/records
| - POST                   /api/departments/{portalKey}/records
| - PATCH                  /api/departments/{portalKey}/records/{id}
| - DELETE                 /api/departments/{portalKey}/records/{id}
| - GET/POST/PATCH/DELETE  /api/products
|
*/
