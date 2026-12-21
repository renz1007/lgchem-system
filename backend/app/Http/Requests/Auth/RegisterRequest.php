<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (! $this->filled('first_name') && $this->filled('full_name')) {
            $parts = preg_split('/\s+/', trim((string) $this->input('full_name')), 2);
            $this->merge([
                'first_name' => $parts[0] ?? '',
                'last_name' => $parts[1] ?? null,
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['nullable', 'string', 'max:100'],
            'username' => ['required', 'string', 'max:50', 'alpha_dash', 'unique:users,username', 'unique:user_accounts,username'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email', 'unique:user_accounts,email'],
            'phone' => ['nullable', 'string', 'regex:/^09[0-9]{9}$/'],
            'password' => ['required', 'string', 'min:8'],
            'password_confirmation' => ['nullable', 'same:password'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'phone.regex' => 'Phone number must be an 11-digit Philippine mobile number starting with 09.',
        ];
    }
}
