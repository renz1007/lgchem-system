<?php

namespace App\Http\Controllers\Api\Storage;

use App\Http\Controllers\Controller;
use App\Http\Requests\Storage\UploadDocumentRequest;
use App\Services\Storage\MediaStreamService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class DocumentController extends Controller
{
    public function __construct(
        private readonly MediaStreamService $mediaStream
    ) {}

    public function types(): JsonResponse
    {
        $rows = DB::table('document_categories as c')
            ->join('document_types as t', 't.category_id', '=', 'c.category_id')
            ->leftJoin('documents as d', 'd.document_type_id', '=', 't.document_type_id')
            ->where('t.is_active', true)
            ->groupBy(
                'c.category_key',
                'c.category_name',
                'c.display_order',
                't.document_type_id',
                't.document_type_name',
                't.description',
                't.display_order'
            )
            ->orderBy('c.display_order')
            ->orderBy('t.display_order')
            ->select([
                'c.category_key as categoryKey',
                'c.category_name as categoryName',
                't.document_type_id as id',
                't.document_type_name as name',
                't.description',
                DB::raw('COUNT(d.document_id) as uploadedFileCount'),
            ])
            ->get();

        return response()->json($rows);
    }

    public function index(): JsonResponse
    {
        $rows = DB::table('documents as d')
            ->join('document_types as t', 't.document_type_id', '=', 'd.document_type_id')
            ->join('document_categories as c', 'c.category_id', '=', 't.category_id')
            ->orderByDesc('d.uploaded_at')
            ->select([
                'd.document_id as id',
                'd.document_type_id as documentTypeId',
                't.document_type_name as docType',
                'c.category_name as categoryName',
                'd.original_filename as fileName',
                'd.mime_type as mimeType',
                'd.file_extension as extension',
                'd.file_size_bytes as sizeBytes',
                'd.storage_path as storagePath',
                'd.uploaded_at as uploadedAt',
            ])
            ->get();

        return response()->json($rows);
    }

    public function store(UploadDocumentRequest $request): JsonResponse
    {
        $file = $request->file('file');
        $docTypeId = $this->resolveDocumentTypeId(
            $request->integer('document_type_id') ?: null,
            $request->input('doc_type')
        );

        if (!$docTypeId) {
            return response()->json([
                'message' => 'A valid document_type_id or doc_type is required.',
            ], 422);
        }

        $storagePath = $file->store('documents', 'local');
        $originalName = $request->input('original_filename') ?: $file->getClientOriginalName();
        $now = now();

        $documentId = DB::table('documents')->insertGetId([
            'document_type_id' => $docTypeId,
            'original_filename' => $originalName,
            'stored_filename' => basename($storagePath),
            'storage_path' => $storagePath,
            'mime_type' => $file->getClientMimeType() ?: 'application/octet-stream',
            'file_extension' => strtolower($file->getClientOriginalExtension()),
            'file_size_bytes' => $file->getSize() ?: 0,
            'file_content' => null,
            'uploaded_at' => $now,
            'updated_at' => $now,
        ]);

        $this->logActivity($documentId, 'UPLOAD', "Uploaded {$originalName}");

        return response()->json([
            'id' => $documentId,
            'documentTypeId' => $docTypeId,
            'fileName' => $originalName,
            'mimeType' => $file->getClientMimeType() ?: 'application/octet-stream',
            'sizeBytes' => $file->getSize() ?: 0,
            'storagePath' => $storagePath,
            'uploadedAt' => $now->toIso8601String(),
        ], 201);
    }

    public function download(int $id): Response
    {
        $doc = DB::table('documents')->where('document_id', $id)->first();
        if (!$doc) {
            return response()->json(['message' => 'Document not found.'], 404);
        }

        $this->logActivity($id, 'DOWNLOAD', "Downloaded {$doc->original_filename}");

        return $this->mediaStream->streamRecordMedia(
            $doc->storage_path ?? null,
            $doc->file_content ?? null,
            $doc->mime_type ?? 'application/octet-stream',
            $doc->original_filename ?? "document-{$id}",
            asAttachment: true
        );
    }

    public function destroy(int $id): JsonResponse
    {
        $doc = DB::table('documents')->where('document_id', $id)->first();
        if (!$doc) {
            return response()->json(['message' => 'Document not found.'], 404);
        }

        if (!empty($doc->storage_path) && Storage::disk('local')->exists($doc->storage_path)) {
            Storage::disk('local')->delete($doc->storage_path);
        }

        $this->logActivity($id, 'DELETE', "Deleted {$doc->original_filename}");
        DB::table('documents')->where('document_id', $id)->delete();

        return response()->json(['deleted' => true, 'id' => $id]);
    }

    private function resolveDocumentTypeId(?int $typeId, ?string $typeName): ?int
    {
        if ($typeId) {
            return DB::table('document_types')->where('document_type_id', $typeId)->exists()
                ? $typeId
                : null;
        }

        if ($typeName) {
            $match = DB::table('document_types')
                ->where('document_type_name', trim($typeName))
                ->value('document_type_id');

            return $match ? (int) $match : null;
        }

        return null;
    }

    private function logActivity(?int $documentId, string $action, string $details): void
    {
        DB::table('document_activity')->insert([
            'document_id' => $documentId,
            'action' => $action,
            'actor_label' => 'API User',
            'activity_at' => now(),
            'details' => $details,
        ]);
    }
}
