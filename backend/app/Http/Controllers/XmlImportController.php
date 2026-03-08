<?php

namespace App\Http\Controllers;

use App\Jobs\ProcessXmlImport;
use App\Models\ImportHistory;
use App\Models\Xml1TongHop;
use App\Models\Xml2Thuoc;
use App\Models\Xml3Dvkt;
use App\Models\Xml4Cls;
use App\Models\Xml5DienBien;
use App\Models\Xml7RaVien;
use App\Models\Xml8TomTat;
use App\Models\Xml9ChungSinh;
use App\Models\Xml11NghiBhxh;
use App\Services\XmlParserService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class XmlImportController extends Controller
{
    /**
     * Chunked upload: receives one chunk at a time.
     * First chunk (chunk_index=0) creates ImportHistory.
     * Last chunk reassembles file.
     */
    public function uploadChunk(Request $request)
    {
        $request->validate([
            'chunk' => 'required|file',
            'chunk_index' => 'required|integer|min:0',
            'total_chunks' => 'required|integer|min:1',
            'file_name' => 'required|string|max:500',
            'import_id' => 'nullable|integer',
        ]);

        $chunkIndex = (int) $request->chunk_index;
        $totalChunks = (int) $request->total_chunks;
        $fileName = $request->file_name;

        // First chunk: create ImportHistory
        if ($chunkIndex === 0) {
            $history = ImportHistory::create([
                'file_name' => $fileName,
                'file_size' => null,
                'file_size_bytes' => null,
                'ngay_import' => now(),
                'so_ho_so' => 0,
                'thanh_cong' => 0,
                'so_loi' => 0,
                'status' => 'uploading',
            ]);
            $importId = $history->id;
        } else {
            $importId = (int) $request->import_id;
            if (!$importId || !ImportHistory::find($importId)) {
                return response()->json(['error' => 'Invalid import_id'], 400);
            }
        }

        // Store chunk
        $chunkDir = "xml-chunks/{$importId}";
        $request->file('chunk')->storeAs($chunkDir, "chunk_{$chunkIndex}");

        // Last chunk: reassemble
        if ($chunkIndex === $totalChunks - 1) {
            $finalPath = "xml-imports/{$importId}_{$fileName}";
            $finalFullPath = Storage::path($finalPath);

            // Ensure directory exists
            $dir = dirname($finalFullPath);
            if (!is_dir($dir)) {
                mkdir($dir, 0755, true);
            }

            // Reassemble chunks sequentially
            $outHandle = fopen($finalFullPath, 'wb');
            for ($i = 0; $i < $totalChunks; $i++) {
                $chunkPath = Storage::path("{$chunkDir}/chunk_{$i}");
                $inHandle = fopen($chunkPath, 'rb');
                while (!feof($inHandle)) {
                    fwrite($outHandle, fread($inHandle, 8192));
                }
                fclose($inHandle);
            }
            fclose($outHandle);

            // Calculate file size
            $fileSize = filesize($finalFullPath);

            // Clean up chunks
            Storage::deleteDirectory($chunkDir);

            // Update history
            ImportHistory::where('id', $importId)->update([
                'file_size' => $this->formatFileSize($fileSize),
                'file_size_bytes' => $fileSize,
                'status' => 'uploaded',
            ]);

            return response()->json([
                'import_id' => $importId,
                'file_name' => $fileName,
                'file_size' => $this->formatFileSize($fileSize),
                'status' => 'uploaded',
                'chunks_received' => $totalChunks,
            ]);
        }

        return response()->json([
            'import_id' => $importId,
            'chunks_received' => $chunkIndex + 1,
        ]);
    }

    /**
     * Legacy single-file upload (kept for backward compatibility with small files).
     */
    public function upload(Request $request)
    {
        $request->validate([
            'xml_file' => 'required|file|max:512000',
        ]);

        $file = $request->file('xml_file');

        $history = ImportHistory::create([
            'file_name' => $file->getClientOriginalName(),
            'file_size' => $this->formatFileSize($file->getSize()),
            'file_size_bytes' => $file->getSize(),
            'ngay_import' => now(),
            'so_ho_so' => 0,
            'thanh_cong' => 0,
            'so_loi' => 0,
            'status' => 'uploaded',
        ]);

        $file->storeAs('xml-imports', $history->id . '_' . $file->getClientOriginalName());

        return response()->json([
            'import_id' => $history->id,
            'file_name' => $history->file_name,
            'file_size' => $history->file_size,
        ]);
    }

    /**
     * Dispatch background processing job.
     */
    public function process($id)
    {
        $history = ImportHistory::findOrFail($id);

        if ($history->status === 'processing') {
            return response()->json(['error' => 'Already processing'], 409);
        }

        // Find the stored file
        $storagePath = $this->findStoragePath($id);
        if (!$storagePath) {
            return response()->json(['error' => 'XML file not found'], 404);
        }

        $history->update(['status' => 'queued']);

        ProcessXmlImport::dispatch($history->id, $storagePath);

        return response()->json([
            'import_id' => $history->id,
            'status' => 'queued',
            'message' => 'Processing started',
        ]);
    }

    /**
     * Poll status for progress tracking.
     */
    public function status($id)
    {
        $history = ImportHistory::findOrFail($id);

        return response()->json([
            'import_id' => $history->id,
            'status' => $history->status ?? 'uploading',
            'file_name' => $history->file_name,
            'so_ho_so' => $history->so_ho_so,
            'total_ho_so' => $history->total_ho_so,
            'thanh_cong' => $history->thanh_cong,
            'so_loi' => $history->so_loi,
            'xml_types' => $history->xml_types,
            'ma_cskcb' => $history->ma_cskcb,
            'nam_qt' => $history->nam_qt,
            'thang_qt' => $history->thang_qt,
            'error_message' => $history->error_message,
        ]);
    }

    public function history(Request $request)
    {
        return ImportHistory::orderByDesc('id')->paginate($request->per_page ?? 20);
    }

    public function hoSoList(Request $request)
    {
        $query = Xml1TongHop::query();

        if ($s = $request->input('search')) {
            $query->where(function ($q) use ($s) {
                $q->where('MA_BN', 'like', "%{$s}%")
                  ->orWhere('HO_TEN', 'like', "%{$s}%");
            });
        }

        if ($v = $request->input('ma_loai_kcb')) {
            $query->where('MA_LOAI_KCB', $v);
        }
        if ($v = $request->input('ma_doituong_kcb')) {
            $query->where('MA_DOITUONG_KCB', $v);
        }
        if ($v = $request->input('ket_qua_dtri')) {
            $query->where('KET_QUA_DTRI', $v);
        }
        if ($v = $request->input('thang_qt')) {
            $query->where('THANG_QT', $v);
        }
        if ($v = $request->input('nam_qt')) {
            $query->where('NAM_QT', $v);
        }
        if ($v = $request->input('ma_khoa')) {
            $query->where('MA_KHOA', 'like', "%{$v}%");
        }
        if ($v = $request->input('ma_cskcb')) {
            $query->where('MA_CSKCB', $v);
        }

        $query->select([
            'id', 'import_id', 'MA_LK', 'MA_BN', 'HO_TEN', 'NGAY_SINH',
            'GIOI_TINH', 'MA_THE_BHYT', 'MA_BENH_CHINH', 'MA_LOAI_KCB',
            'MA_DOITUONG_KCB', 'NGAY_VAO', 'NGAY_RA', 'SO_NGAY_DTRI',
            'KET_QUA_DTRI', 'MA_KHOA', 'T_TONGCHI_BV', 'T_BHTT',
            'T_BNCCT', 'T_BNTT', 'T_THUOC', 'T_VTYT', 'THANG_QT', 'NAM_QT',
            'MA_CSKCB', 'status',
        ]);

        $query->orderByDesc('id');

        return $query->paginate($request->input('per_page', 25));
    }

    public function hoSoFilters()
    {
        return response()->json([
            'thang_qt' => Xml1TongHop::distinct()->whereNotNull('THANG_QT')
                ->pluck('THANG_QT')->sort()->values(),
            'nam_qt' => Xml1TongHop::distinct()->whereNotNull('NAM_QT')
                ->pluck('NAM_QT')->sort()->values(),
            'dm_cskcb' => DB::table('dm_cskcb')->select('ma', 'ten')->orderBy('ma')->get(),
            'dm_doi_tuong' => DB::table('dm_doi_tuong')->select('ma', 'ten')->orderBy('ma')->get(),
            'dm_loai_kcb' => DB::table('dm_loai_kcb')->select('ma', 'ten')->orderBy('ma')->get(),
        ]);
    }

    public function xmlList(Request $request, string $type)
    {
        $models = [
            'xml2' => Xml2Thuoc::class,
            'xml3' => Xml3Dvkt::class,
            'xml4' => Xml4Cls::class,
            'xml5' => Xml5DienBien::class,
            'xml7' => Xml7RaVien::class,
            'xml8' => Xml8TomTat::class,
            'xml9' => Xml9ChungSinh::class,
            'xml11' => Xml11NghiBhxh::class,
        ];

        $modelClass = $models[$type] ?? null;
        if (!$modelClass) {
            return response()->json(['error' => 'Invalid XML type'], 400);
        }

        $query = $modelClass::query();

        if ($s = $request->input('search')) {
            $query->where('MA_LK', 'like', "%{$s}%");
        }
        if ($v = $request->input('ma_cskcb')) {
            $org = DB::table('dm_cskcb')->where('ma', $v)->first();
            if ($org) {
                $query->withoutGlobalScope('organization')->where($modelClass::query()->getModel()->getTable() . '.dm_cskcb_id', $org->id);
            }
        }
        if ($v = $request->input('thang_qt')) {
            $ids = ImportHistory::where('thang_qt', $v)->pluck('id');
            $query->whereIn('import_id', $ids);
        }
        if ($v = $request->input('nam_qt')) {
            $ids = ImportHistory::where('nam_qt', $v)->pluck('id');
            $query->whereIn('import_id', $ids);
        }

        $query->orderByDesc('id');

        return $query->paginate($request->input('per_page', 25));
    }

    private function findStoragePath($id): ?string
    {
        $files = Storage::files('xml-imports');
        foreach ($files as $file) {
            if (str_starts_with(basename($file), $id . '_')) {
                return $file;
            }
        }
        return null;
    }

    private function formatFileSize($bytes)
    {
        if ($bytes >= 1073741824) return number_format($bytes / 1073741824, 2) . ' GB';
        if ($bytes >= 1048576) return number_format($bytes / 1048576, 2) . ' MB';
        if ($bytes >= 1024) return number_format($bytes / 1024, 2) . ' KB';
        return $bytes . ' bytes';
    }
}
