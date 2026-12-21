<?php

namespace App\Http\Controllers\Api\Departments;

use App\Http\Controllers\Controller;
use App\Http\Requests\Departments\StoreProductRequest;
use App\Http\Requests\Departments\UpdateProductRequest;
use App\Models\Product;
use App\Services\Departments\ProductService;
use Illuminate\Http\JsonResponse;

class ProductController extends Controller
{
    public function __construct(
        private readonly ProductService $service
    ) {}

    public function index(): JsonResponse
    {
        return response()->json($this->service->listAll());
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        $product = $this->service->create($request->validated());

        return response()->json($product->toApiArray(), 201);
    }

    public function update(UpdateProductRequest $request, int $id): JsonResponse
    {
        $product = Product::findOrFail($id);
        $updated = $this->service->update($product, $request->validated());

        return response()->json($updated->toApiArray());
    }

    public function destroy(int $id): JsonResponse
    {
        $product = Product::findOrFail($id);
        $this->service->delete($product);

        return response()->json(['deleted' => true, 'id' => $id]);
    }
}
