<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Eloquent model for `products` (09_products.sql).
 */
class Product extends Model
{
    protected $table = 'products';

    protected $fillable = [
        'product_name',
        'sku',
        'category',
        'unit',
        'cost_price',
        'profit_margin',
        'selling_price',
        'profit_per_item',
        'stock_quantity',
        'product_status',
        'description',
        'product_image',
        'image_mime_type',
    ];

    protected $hidden = [
        'product_image',
    ];

    protected $casts = [
        'cost_price' => 'float',
        'profit_margin' => 'float',
        'selling_price' => 'float',
        'profit_per_item' => 'float',
        'stock_quantity' => 'integer',
    ];

    /**
     * Format the product to match `product_inventory` view & React products-service.js.
     */
    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->product_name,
            'sku' => $this->sku,
            'category' => $this->category ?? '',
            'unit' => $this->unit,
            'cost' => (float) $this->cost_price,
            'margin' => (float) $this->profit_margin,
            'price' => (float) $this->selling_price,
            'profit' => (float) $this->profit_per_item,
            'stock' => (int) $this->stock_quantity,
            'status' => $this->product_status,
            'description' => $this->description ?? '',
            'hasImage' => ! empty($this->image_mime_type),
            'imageMimeType' => $this->image_mime_type,
            'createdAt' => $this->created_at?->getTimestampMs(),
            'updatedAt' => $this->updated_at?->getTimestampMs(),
        ];
    }
}
