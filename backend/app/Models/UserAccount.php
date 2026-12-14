<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UserAccount extends Model
{
    protected $table = 'user_accounts';

    protected $primaryKey = 'account_id';

    /**
     * @var array<int, string>
     */
    protected $fillable = [
        'full_name',
        'username',
        'email',
        'account_role',
        'account_status',
        'date_created',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date_created' => 'date',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(AccountActivityLog::class, 'account_id', 'account_id');
    }
}
