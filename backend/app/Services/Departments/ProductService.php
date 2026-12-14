<?php

namespace App\Services\Departments;

use App\Models\Product;

class ProductService
{
    public function listAll(): array
    {
        return Product::query()
            ->orderByDesc('updated_at')
            ->get()
            ->map(fn (Product $product) => $product->toApiArray())
            ->all();
    }

    public function create(array $data): Product
    {
        $cost = max(0, (float) ($data['cost'] ?? $data['cost_price'] ?? 0));
        $margin = max(0, (float) ($data['margin'] ?? $data['profit_margin'] ?? 0));
        $profit = array_key_exists('profit', $data) || array_key_exists('profit_per_item', $data)
            ? max(0, (float) ($data['profit'] ?? $data['profit_per_item']))
            : round(($cost * $margin) / 100, 2);
        $price = array_key_exists('price', $data) || array_key_exists('selling_price', $data)
            ? max(0, (float) ($data['price'] ?? $data['selling_price']))
            : round($cost + $profit, 2);

        return Product::create([
            'product_name' => trim((string) ($data['name'] ?? $data['product_name'])),
            'sku' => strtoupper(trim((string) $data['sku'])),
            'category' => $data['category'] ?? null,
            'unit' => trim((string) ($data['unit'] ?? 'pc')),
            'cost_price' => $cost,
            'profit_margin' => $margin,
            'selling_price' => $price,
            'profit_per_item' => $profit,
            'stock_quantity' => max(0, (int) ($data['stock'] ?? $data['stock_quantity'] ?? 0)),
            'product_status' => $data['status'] ?? $data['product_status'] ?? 'active',
            'description' => $data['description'] ?? null,
        ]);
    }

    public function update(Product $product, array $data): Product
    {
        $updates = [];

        if (array_key_exists('name', $data) || array_key_exists('product_name', $data)) {
            $updates['product_name'] = trim((string) ($data['name'] ?? $data['product_name']));
        }
        if (array_key_exists('sku', $data)) {
            $updates['sku'] = strtoupper(trim((string) $data['sku']));
        }
        if (array_key_exists('category', $data)) {
            $updates['category'] = $data['category'];
        }
        if (array_key_exists('unit', $data)) {
            $updates['unit'] = trim((string) $data['unit']);
        }
        if (array_key_exists('cost', $data) || array_key_exists('cost_price', $data)) {
            $updates['cost_price'] = max(0, (float) ($data['cost'] ?? $data['cost_price']));
        }
        if (array_key_exists('margin', $data) || array_key_exists('profit_margin', $data)) {
            $updates['profit_margin'] = max(0, (float) ($data['margin'] ?? $data['profit_margin']));
        }
        if (array_key_exists('price', $data) || array_key_exists('selling_price', $data)) {
            $updates['selling_price'] = max(0, (float) ($data['price'] ?? $data['selling_price']));
        }
        if (array_key_exists('profit', $data) || array_key_exists('profit_per_item', $data)) {
            $updates['profit_per_item'] = max(0, (float) ($data['profit'] ?? $data['profit_per_item']));
        }
        if (array_key_exists('stock', $data) || array_key_exists('stock_quantity', $data)) {
            $updates['stock_quantity'] = max(0, (int) ($data['stock'] ?? $data['stock_quantity']));
        }
        if (array_key_exists('status', $data) || array_key_exists('product_status', $data)) {
            $updates['product_status'] = $data['status'] ?? $data['product_status'];
        }
        if (array_key_exists('description', $data)) {
            $updates['description'] = $data['description'];
        }

        if ($updates !== []) {
            $product->update($updates);
        }

        return $product->fresh();
    }

    public function delete(Product $product): void
    {
        $product->delete();
    }
}
