<?php

namespace App\Http\Requests\Departments;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $productId = $this->route('id');

        return [
            'name' => ['sometimes', 'string', 'max:150'],
            'product_name' => ['sometimes', 'string', 'max:150'],
            'sku' => [
                'sometimes',
                'string',
                'max:60',
                Rule::unique('products', 'sku')->ignore($productId),
            ],
            'category' => ['sometimes', 'nullable', 'string', 'max:80'],
            'unit' => ['sometimes', 'string', 'max:40'],
            'cost' => ['sometimes', 'numeric', 'min:0'],
            'cost_price' => ['sometimes', 'numeric', 'min:0'],
            'margin' => ['sometimes', 'numeric', 'min:0'],
            'profit_margin' => ['sometimes', 'numeric', 'min:0'],
            'price' => ['sometimes', 'numeric', 'min:0'],
            'selling_price' => ['sometimes', 'numeric', 'min:0'],
            'profit' => ['sometimes', 'numeric', 'min:0'],
            'profit_per_item' => ['sometimes', 'numeric', 'min:0'],
            'stock' => ['sometimes', 'integer', 'min:0'],
            'stock_quantity' => ['sometimes', 'integer', 'min:0'],
            'status' => ['sometimes', 'in:active,inactive'],
            'product_status' => ['sometimes', 'in:active,inactive'],
            'description' => ['sometimes', 'nullable', 'string', 'max:1500'],
        ];
    }
}
