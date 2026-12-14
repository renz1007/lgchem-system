<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Department Records, Products, Calendar & ID Register (Owner: Raymark Oronan)
|--------------------------------------------------------------------------
|
| Schemas: 06_calendar.sql, 08_id_register.sql, 09_products.sql, 10_department_records.sql
| Controllers: App\Http\Controllers\Api\Departments\*
|
| Planned endpoints (see docs/api-contract.md):
| - GET    /api/departments/{portalKey}/records
| - POST   /api/departments/{portalKey}/records
| - PATCH  /api/departments/{portalKey}/records/{id}
| - DELETE /api/departments/{portalKey}/records/{id}
| - GET/POST/PATCH/DELETE /api/products
| - GET/POST/PATCH/DELETE /api/calendar
| - GET/POST/DELETE /api/id-register
|
*/
