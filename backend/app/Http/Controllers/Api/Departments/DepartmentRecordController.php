<?php

namespace App\Http\Controllers\Api\Departments;

use App\Http\Controllers\Controller;
use App\Http\Requests\Departments\StoreDepartmentRecordRequest;
use App\Http\Requests\Departments\UpdateDepartmentRecordRequest;
use App\Models\DepartmentRecord;
use App\Services\Departments\DepartmentRecordService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DepartmentRecordController extends Controller
{
    public function __construct(
        private readonly DepartmentRecordService $service
    ) {}

    public function index(Request $request, string $portalKey): JsonResponse
    {
        $division = $request->query('division');
        $records = $this->service->listByPortal(
            $portalKey,
            is_string($division) ? $division : null
        );

        return response()->json($records);
    }

    public function store(StoreDepartmentRecordRequest $request, string $portalKey): JsonResponse
    {
        $record = $this->service->create(
            $portalKey,
            $request->validated(),
            $request->user()?->id
        );

        return response()->json($record->toApiArray(), 201);
    }

    public function update(
        UpdateDepartmentRecordRequest $request,
        string $portalKey,
        string $id
    ): JsonResponse {
        $record = DepartmentRecord::query()
            ->where('portal_key', $portalKey)
            ->where('record_id', $id)
            ->firstOrFail();

        $updated = $this->service->update($record, $request->validated());

        return response()->json($updated->toApiArray());
    }

    public function destroy(string $portalKey, string $id): JsonResponse
    {
        $record = DepartmentRecord::query()
            ->where('portal_key', $portalKey)
            ->where('record_id', $id)
            ->firstOrFail();

        $this->service->delete($record);

        return response()->json(['deleted' => true, 'id' => $id]);
    }
}
