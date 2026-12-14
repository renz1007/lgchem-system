<?php

namespace App\Http\Requests\Storage;

use Illuminate\Foundation\Http\FormRequest;

class UploadDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'max:25600'],
            'document_type_id' => ['nullable', 'integer', 'min:1'],
            'doc_type' => ['nullable', 'string', 'max:150'],
            'original_filename' => ['nullable', 'string', 'max:255'],
        ];
    }
}
