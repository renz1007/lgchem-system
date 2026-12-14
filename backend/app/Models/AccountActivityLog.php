<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AccountActivityLog extends Model
{
    protected $table = 'account_activity_logs';

    protected $primaryKey = 'log_id';

    public $timestamps = false;

    /**
     * @var array<int, string>
     */
    protected $fillable = [
        'account_id',
        'action_type',
        'performed_by',
        'details',
        'action_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'action_at' => 'datetime',
        ];
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(UserAccount::class, 'account_id', 'account_id');
    }

    public function performer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'performed_by', 'user_id');
    }
}
