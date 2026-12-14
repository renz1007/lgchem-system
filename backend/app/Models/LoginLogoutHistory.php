<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LoginLogoutHistory extends Model
{
    protected $table = 'login_logout_history';

    protected $primaryKey = 'event_id';

    public $timestamps = false;

    /**
     * @var array<int, string>
     */
    protected $fillable = [
        'session_id',
        'user_id',
        'account_id',
        'full_name',
        'username',
        'email',
        'role',
        'activity',
        'occurred_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'occurred_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function scopeLogins(Builder $query): Builder
    {
        return $query->where('activity', 'LOGIN');
    }

    public function scopeLogouts(Builder $query): Builder
    {
        return $query->where('activity', 'LOGOUT');
    }

    public function scopeForSession(Builder $query, string $sessionId): Builder
    {
        return $query->where('session_id', $sessionId);
    }
}
