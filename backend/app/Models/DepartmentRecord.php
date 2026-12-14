<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Eloquent model for `department_records` (10_department_records.sql).
 * Shared across accounting, sales, after-sales, and credit-collection portals.
 */
class DepartmentRecord extends Model
{
    protected $table = 'department_records';

    protected $primaryKey = 'record_id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'record_id',
        'portal_key',
        'division',
        'title',
        'category',
        'reference_no',
        'amount',
        'status',
        'record_date',
        'notes',
        'metadata',
        'created_by',
    ];

    protected $casts = [
        'amount' => 'float',
        'metadata' => 'array',
        'record_date' => 'date:Y-m-d',
    ];

    /**
     * Format the record to match the React SPA department-records-service contract.
     */
    public function toApiArray(): array
    {
        return [
            'id' => $this->record_id,
            'portalKey' => $this->portal_key,
            'division' => $this->division ?? '',
            'title' => $this->title,
            'category' => $this->category,
            'referenceNo' => $this->reference_no ?? '',
            'amount' => (float) $this->amount,
            'status' => $this->status,
            'recordDate' => $this->record_date?->format('Y-m-d') ?? '',
            'notes' => $this->notes ?? '',
            'metadata' => $this->metadata ?? [],
            'createdBy' => $this->created_by,
            'createdAt' => $this->created_at?->getTimestampMs(),
            'updatedAt' => $this->updated_at?->getTimestampMs(),
        ];
    }
}
