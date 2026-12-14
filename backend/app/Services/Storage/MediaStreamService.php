<?php

namespace App\Services\Storage;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class MediaStreamService
{
    /**
     * Stream a file from Laravel Storage when available, falling back to inline BLOB data.
     */
    public function streamRecordMedia(
        ?string $storagePath,
        ?string $blobData,
        string $mimeType,
        string $filename,
        bool $asAttachment = false
    ): Response {
        $safeMime = $mimeType !== '' ? $mimeType : 'application/octet-stream';
        $disposition = $asAttachment ? 'attachment' : 'inline';
        $safeName = str_replace('"', '', $filename !== '' ? $filename : 'file');

        if ($storagePath && Storage::disk('local')->exists($storagePath)) {
            $headers = [
                'Content-Type' => $safeMime,
                'Content-Disposition' => "{$disposition}; filename=\"{$safeName}\"",
            ];

            return $asAttachment
                ? Storage::disk('local')->download($storagePath, $safeName, $headers)
                : Storage::disk('local')->response($storagePath, $safeName, $headers);
        }

        if ($blobData !== null && $blobData !== '') {
            return response($blobData, 200, [
                'Content-Type' => $safeMime,
                'Content-Disposition' => "{$disposition}; filename=\"{$safeName}\"",
                'Content-Length' => (string) strlen($blobData),
            ]);
        }

        return new JsonResponse(['message' => 'File not found.'], 404);
    }
}
