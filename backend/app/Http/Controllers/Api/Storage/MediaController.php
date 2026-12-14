<?php

namespace App\Http\Controllers\Api\Storage;

use App\Http\Controllers\Controller;
use App\Services\Storage\MediaStreamService;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class MediaController extends Controller
{
    public function __construct(
        private readonly MediaStreamService $mediaStream
    ) {}

    public function announcementAttachment(int $id): Response
    {
        $attachment = DB::table('announcement_attachments')
            ->where('announcement_id', $id)
            ->orWhere('attachment_id', $id)
            ->first();

        if (!$attachment) {
            return response()->json(['message' => 'Announcement attachment not found.'], 404);
        }

        return $this->mediaStream->streamRecordMedia(
            $attachment->storage_path ?? null,
            $attachment->file_data ?? null,
            $attachment->mime_type ?? 'application/octet-stream',
            $attachment->file_name ?? "announcement-{$id}",
            asAttachment: true
        );
    }

    public function productImage(int $id): Response
    {
        $product = DB::table('products')->where('id', $id)->first();
        if (!$product) {
            return response()->json(['message' => 'Product not found.'], 404);
        }

        return $this->mediaStream->streamRecordMedia(
            $product->storage_path ?? null,
            $product->product_image ?? null,
            $product->image_mime_type ?? 'image/jpeg',
            ($product->sku ?? "product-{$id}") . '.jpg',
            asAttachment: false
        );
    }

    public function idRegisterPhoto(string $employeeId): Response
    {
        $record = DB::table('employee_id_register')
            ->where('employee_id', $employeeId)
            ->orWhere('id', $employeeId)
            ->first();

        if (!$record) {
            return response()->json(['message' => 'Employee photo not found.'], 404);
        }

        return $this->mediaStream->streamRecordMedia(
            $record->storage_path ?? null,
            $record->profile_photo ?? null,
            $record->photo_mime_type ?? 'image/jpeg',
            ($record->employee_id ?? "employee-{$employeeId}") . '.jpg',
            asAttachment: false
        );
    }
}
