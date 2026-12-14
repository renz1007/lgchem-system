<?php

namespace App\Services\Auth;

use App\Models\AccountActivityLog;
use App\Models\LoginLogoutHistory;
use App\Models\User;
use App\Models\UserAccount;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class AuthService
{
    /**
     * Self-register a new account (defaults to Employee role & Pending approval).
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function register(array $data): array
    {
        return DB::transaction(function () use ($data) {
            $firstName = trim((string) $data['first_name']);
            $lastName = isset($data['last_name']) && $data['last_name'] !== ''
                ? trim((string) $data['last_name'])
                : null;
            $fullName = trim(implode(' ', array_filter([$firstName, $lastName])));

            $user = User::create([
                'first_name' => $firstName,
                'last_name' => $lastName,
                'email' => strtolower(trim((string) $data['email'])),
                'phone' => $data['phone'] ?? null,
                'username' => trim((string) $data['username']),
                'password_hash' => Hash::make((string) $data['password']),
                'role' => 'Employee',
                'account_status' => 'Inactive',
            ]);

            $account = UserAccount::create([
                'full_name' => $fullName,
                'username' => $user->username,
                'email' => $user->email,
                'account_role' => 'Employee',
                'account_status' => 'Pending',
                'date_created' => now()->toDateString(),
            ]);

            AccountActivityLog::create([
                'account_id' => $account->account_id,
                'action_type' => 'ACCOUNT_CREATED',
                'performed_by' => $user->user_id,
                'details' => 'Self-registered account (Pending admin activation).',
                'action_at' => now(),
            ]);

            return [
                'message' => 'Registration submitted. Your account is pending administrator approval.',
                'user' => $this->formatUser($user),
                'accountStatus' => $account->account_status,
            ];
        });
    }

    /**
     * Authenticate by username or email, issue Sanctum token, and log LOGIN event.
     *
     * @return array<string, mixed>
     */
    public function login(string $identifier, string $password): array
    {
        $normalized = trim($identifier);

        $user = User::query()
            ->where('username', $normalized)
            ->orWhere('email', strtolower($normalized))
            ->first();

        if (! $user || ! Hash::check($password, $user->password_hash)) {
            throw new AuthenticationException('Invalid username/email or password.');
        }

        if ($user->account_status !== 'Active') {
            throw new AccessDeniedHttpException(
                'Account is not active (current status: '.$user->account_status.').'
            );
        }

        $sessionId = (string) Str::uuid();
        $token = $user->createToken($sessionId)->plainTextToken;

        LoginLogoutHistory::create([
            'session_id' => $sessionId,
            'user_id' => $user->user_id,
            'account_id' => (string) $user->user_id,
            'full_name' => $user->full_name,
            'username' => $user->username,
            'email' => $user->email,
            'role' => $user->role,
            'activity' => 'LOGIN',
            'occurred_at' => now(),
        ]);

        return [
            'user' => $this->formatUser($user),
            'token' => $token,
            'tokenType' => 'Bearer',
            'sessionId' => $sessionId,
        ];
    }

    /**
     * Record LOGOUT in login_logout_history and revoke the current Sanctum token.
     *
     * @return array<string, mixed>
     */
    public function logout(User $user, ?string $headerSessionId = null): array
    {
        $currentToken = $user->currentAccessToken();
        $sessionId = $headerSessionId && trim($headerSessionId) !== ''
            ? trim($headerSessionId)
            : ($currentToken?->name ?: (string) Str::uuid());

        $lastLogin = LoginLogoutHistory::query()
            ->forSession($sessionId)
            ->logins()
            ->latest('occurred_at')
            ->first();

        $occurredAt = now()->startOfSecond();
        if ($lastLogin && $lastLogin->occurred_at && $occurredAt->lessThanOrEqualTo($lastLogin->occurred_at->copy()->startOfSecond())) {
            $occurredAt = $lastLogin->occurred_at->copy()->startOfSecond()->addSecond();
        }

        LoginLogoutHistory::create([
            'session_id' => $sessionId,
            'user_id' => $user->user_id,
            'account_id' => (string) $user->user_id,
            'full_name' => $user->full_name,
            'username' => $user->username,
            'email' => $user->email,
            'role' => $user->role,
            'activity' => 'LOGOUT',
            'occurred_at' => $occurredAt,
        ]);

        $currentToken?->delete();

        return [
            'message' => 'Logged out successfully.',
            'sessionId' => $sessionId,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatUser(User $user): array
    {
        return [
            'userId' => $user->user_id,
            'firstName' => $user->first_name,
            'lastName' => $user->last_name,
            'fullName' => $user->full_name,
            'username' => $user->username,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $user->role,
            'accountStatus' => $user->account_status,
        ];
    }
}
