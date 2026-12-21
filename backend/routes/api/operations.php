<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Operational Modules Routes (Owner: Terrence John Manlapaz)
|--------------------------------------------------------------------------
|
| Schemas: 04_announcements.sql, 05_attendance.sql, 06_calendar.sql, 08_id_register.sql
| Controllers: App\Http\Controllers\Api\Operations\*
|
| Planned endpoints (see docs/technical/api-contract.md):
| - GET/POST/DELETE        /api/announcements
| - GET/POST               /api/attendance
| - PATCH                  /api/attendance/{id}/timeout
| - GET/POST/PATCH/DELETE  /api/calendar
| - GET/POST/DELETE        /api/id-register
|
*/
