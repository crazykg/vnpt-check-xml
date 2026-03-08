<?php

namespace App\Jobs;

use App\Models\ImportHistory;
use App\Services\XmlParserService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class ProcessXmlImport implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 1800; // 30 minutes
    public int $tries = 1;

    public function __construct(
        public int $importId,
        public string $storagePath
    ) {}

    public function handle(): void
    {
        $history = ImportHistory::withoutGlobalScopes()->findOrFail($this->importId);
        $organizationId = $history->dm_cskcb_id;
        $history->update(['status' => 'processing']);

        $fullPath = Storage::path($this->storagePath);
        $parser = new XmlParserService();

        $successCount = 0;
        $errorCount = 0;
        $xmlTypes = [];
        $errors = [];

        try {
            // Phase 1: Quick count for progress tracking
            $totalHoSo = $parser->countHoSo($fullPath);
            $history->update(['total_ho_so' => $totalHoSo]);

            // Phase 2: Disable index checks for performance
            DB::statement('SET unique_checks=0');
            DB::statement('SET foreign_key_checks=0');

            $hoSoProcessed = 0;

            // Phase 3: Stream parse, micro-transaction per HOSO
            $meta = $parser->parseFile($fullPath, function ($index, $hoSoData) use (
                &$hoSoProcessed, &$successCount, &$errorCount, &$xmlTypes, &$errors, $history, $organizationId
            ) {
                DB::beginTransaction();
                try {
                    // Bulk insert XML1
                    if (!empty($hoSoData['xml1'])) {
                        if (!in_array('XML1', $xmlTypes)) $xmlTypes[] = 'XML1';
                        $rows = array_map(fn($r) => array_merge($r, [
                            'import_id' => $this->importId,
                            'dm_cskcb_id' => $organizationId,
                            'status' => 'done',
                        ]), $hoSoData['xml1']);
                        DB::table('xml1_tong_hop')->insert($rows);
                        $successCount += count($rows);
                    }

                    // Bulk insert XML2
                    if (!empty($hoSoData['xml2'])) {
                        if (!in_array('XML2', $xmlTypes)) $xmlTypes[] = 'XML2';
                        $rows = array_map(fn($r) => array_merge($r, [
                            'import_id' => $this->importId,
                            'dm_cskcb_id' => $organizationId,
                        ]), $hoSoData['xml2']);
                        foreach (array_chunk($rows, 100) as $chunk) {
                            DB::table('xml2_thuoc')->insert($chunk);
                        }
                        $successCount += count($rows);
                    }

                    // Bulk insert XML3
                    if (!empty($hoSoData['xml3'])) {
                        if (!in_array('XML3', $xmlTypes)) $xmlTypes[] = 'XML3';
                        $rows = array_map(fn($r) => array_merge($r, [
                            'import_id' => $this->importId,
                            'dm_cskcb_id' => $organizationId,
                        ]), $hoSoData['xml3']);
                        foreach (array_chunk($rows, 100) as $chunk) {
                            DB::table('xml3_dvkt')->insert($chunk);
                        }
                        $successCount += count($rows);
                    }

                    DB::commit();
                } catch (\Exception $e) {
                    DB::rollBack();
                    $errorCount++;
                    $errors[] = "HOSO {$index}: " . substr($e->getMessage(), 0, 200);
                    Log::warning("ProcessXmlImport HOSO {$index} error", [
                        'import_id' => $this->importId,
                        'error' => $e->getMessage(),
                    ]);
                }

                $hoSoProcessed++;

                // Update progress every 10 HOSO
                if ($hoSoProcessed % 10 === 0) {
                    ImportHistory::withoutGlobalScopes()->where('id', $this->importId)->update([
                        'so_ho_so' => $hoSoProcessed,
                        'so_loi' => $errorCount,
                    ]);
                }
            });

            // Phase 4: Re-enable index checks
            DB::statement('SET unique_checks=1');
            DB::statement('SET foreign_key_checks=1');

            // Phase 5: Final update
            $history->update([
                'status' => 'completed',
                'so_ho_so' => $hoSoProcessed,
                'total_ho_so' => $hoSoProcessed,
                'thanh_cong' => $errorCount === 0 ? 1 : 0,
                'so_loi' => $errorCount,
                'xml_types' => $xmlTypes,
                'ma_cskcb' => $meta['ma_cskcb'] ?? null,
                'nam_qt' => $meta['nam_qt'] ?? null,
                'thang_qt' => $meta['thang_qt'] ?? null,
                'error_message' => $errorCount > 0 ? implode("\n", array_slice($errors, 0, 20)) : null,
            ]);

            Log::info("ProcessXmlImport completed", [
                'import_id' => $this->importId,
                'ho_so' => $hoSoProcessed,
                'success' => $successCount,
                'errors' => $errorCount,
            ]);

        } catch (\Exception $e) {
            // Re-enable index checks on failure
            DB::statement('SET unique_checks=1');
            DB::statement('SET foreign_key_checks=1');

            $history->update([
                'status' => 'failed',
                'so_loi' => $errorCount + 1,
                'error_message' => substr($e->getMessage(), 0, 1000),
            ]);

            Log::error("ProcessXmlImport failed", [
                'import_id' => $this->importId,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
