<?php

namespace App\Services\Departments;

use App\Models\DepartmentRecord;
use Illuminate\Support\Str;

class DepartmentRecordService
{
    public const VALID_PORTALS = [
        'accounting',
        'sales',
        'after-sales',
        'credit-collection',
    ];

    public function listByPortal(string $portalKey, ?string $division = null): array
    {
        $query = DepartmentRecord::query()
            ->where('portal_key', $portalKey)
            ->orderByDesc('record_date')
            ->orderByDesc('created_at');

        if ($division !== null && $division !== '') {
            $query->where('division', $division);
        }

        return $query->get()
            ->map(fn (DepartmentRecord $record) => $record->toApiArray())
            ->all();
    }

    public function create(string $portalKey, array $data, ?int $userId = null): DepartmentRecord
    {
        $recordId = ! empty($data['id'])
            ? (string) $data['id']
            : 'rec-'.Str::uuid()->toString();

        return DepartmentRecord::create([
            'record_id' => $recordId,
            'portal_key' => $portalKey,
            'division' => $data['division'] ?? null,
            'title' => trim((string) $data['title']),
            'category' => trim((string) $data['category']),
            'reference_no' => $data['referenceNo'] ?? $data['reference_no'] ?? null,
            'amount' => max(0, (float) ($data['amount'] ?? 0)),
            'status' => $data['status'] ?? 'Pending',
            'record_date' => $data['recordDate'] ?? $data['record_date'] ?? now()->toDateString(),
            'notes' => $data['notes'] ?? null,
            'metadata' => $data['metadata'] ?? [],
            'created_by' => $userId,
        ]);
    }

    public function update(DepartmentRecord $record, array $data): DepartmentRecord
    {
        $updates = [];

        if (array_key_exists('division', $data)) {
            $updates['division'] = $data['division'];
        }
        if (array_key_exists('title', $data)) {
            $updates['title'] = trim((string) $data['title']);
        }
        if (array_key_exists('category', $data)) {
            $updates['category'] = trim((string) $data['category']);
        }
        if (array_key_exists('referenceNo', $data) || array_key_exists('reference_no', $data)) {
            $updates['reference_no'] = $data['referenceNo'] ?? $data['reference_no'];
        }
        if (array_key_exists('amount', $data)) {
            $updates['amount'] = max(0, (float) $data['amount']);
        }
        if (array_key_exists('status', $data)) {
            $updates['status'] = $data['status'];
        }
        if (array_key_exists('recordDate', $data) || array_key_exists('record_date', $data)) {
            $updates['record_date'] = $data['recordDate'] ?? $data['record_date'];
        }
        if (array_key_exists('notes', $data)) {
            $updates['notes'] = $data['notes'];
        }
        if (array_key_exists('metadata', $data)) {
            $updates['metadata'] = array_merge($record->metadata ?? [], $data['metadata'] ?? []);
        }

        if ($updates !== []) {
            $record->update($updates);
        }

        return $record->fresh();
    }

    public function delete(DepartmentRecord $record): void
    {
        $record->delete();
    }
}
