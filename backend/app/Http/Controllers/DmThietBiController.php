<?php

namespace App\Http\Controllers;

use App\Models\DmThietBi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DmThietBiController extends Controller
{
    public function index(Request $request)
    {
        $isAdmin = auth()->user()->role === 'super_admin' || auth()->user()->role === 'org_admin';

        $query = $isAdmin && !auth()->user()->dm_cskcb_id
            ? DmThietBi::withoutGlobalScopes()
            : DmThietBi::query();

        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ten_tb', 'like', "%{$search}%")
                  ->orWhere('ky_hieu', 'like', "%{$search}%")
                  ->orWhere('ma_may', 'like', "%{$search}%");
            });
        }

        if ($isAdmin && $request->cskcb) {
            $query->where('cskcb', $request->cskcb);
        }

        if ($request->has('hieuluc')) {
            $query->where('hieuluc', $request->hieuluc);
        }

        return $query->orderBy('ten_tb')->paginate($request->per_page ?? 20);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'ten_tb' => 'required|string|max:500',
            'ky_hieu' => 'nullable|string|max:100',
            'congty_sx' => 'nullable|string|max:255',
            'nuoc_sx' => 'nullable|string|max:100',
            'nam_sx' => 'nullable|integer|min:1900|max:2099',
            'nam_sd' => 'nullable|integer|min:1900|max:2099',
            'ma_may' => 'nullable|string|max:100|unique:dm_thiet_bi,ma_may',
            'so_luu_hanh' => 'nullable|string|max:50',
            'cskcb' => 'nullable|string|max:10',
            'hieuluc' => 'nullable|boolean',
        ]);

        $validated['hieuluc'] = $validated['hieuluc'] ?? 1;
        $record = DmThietBi::create($validated);

        return response()->json($record, 201);
    }

    public function update(Request $request, $id)
    {
        $record = DmThietBi::findOrFail($id);

        $validated = $request->validate([
            'ten_tb' => 'sometimes|string|max:500',
            'ky_hieu' => 'nullable|string|max:100',
            'congty_sx' => 'nullable|string|max:255',
            'nuoc_sx' => 'nullable|string|max:100',
            'nam_sx' => 'nullable|integer|min:1900|max:2099',
            'nam_sd' => 'nullable|integer|min:1900|max:2099',
            'ma_may' => 'nullable|string|max:100|unique:dm_thiet_bi,ma_may,' . $id,
            'so_luu_hanh' => 'nullable|string|max:50',
            'cskcb' => 'nullable|string|max:10',
            'hieuluc' => 'nullable|boolean',
        ]);

        $record->update($validated);

        return response()->json($record);
    }

    public function destroy($id)
    {
        $record = DmThietBi::findOrFail($id);
        $record->delete();

        return response()->json(['message' => 'Deleted']);
    }

    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:xlsx,xls,csv',
        ]);

        $file = $request->file('file');
        $spreadsheet = \PhpOffice\PhpSpreadsheet\IOFactory::load($file->getPathname());
        $sheet = $spreadsheet->getActiveSheet();
        $rows = $sheet->toArray(null, true, true, true);

        $header = array_shift($rows);
        $inserted = 0;
        $updated = 0;
        $errors = [];
        $errorRows = [];

        DB::beginTransaction();
        try {
            foreach ($rows as $i => $row) {
                $ma_may = trim($row['H'] ?? '');
                $cskcb = trim($row['A'] ?? '');

                if (empty($ma_may)) {
                    $msg = "Mã máy (cột H) trống";
                    $errors[] = "Row " . ($i) . ": " . $msg;
                    $errorRows[] = ['row' => $i, 'data' => array_values($row), 'msg' => $msg];
                    continue;
                }

                try {
                    $record = DmThietBi::withoutGlobalScope('organization')->updateOrCreate(
                        ['ma_may' => $ma_may, 'cskcb' => $cskcb],
                        [
                            'ten_tb' => trim($row['B'] ?? ''),
                            'ky_hieu' => trim($row['C'] ?? ''),
                            'congty_sx' => trim($row['D'] ?? ''),
                            'nuoc_sx' => trim($row['E'] ?? ''),
                            'nam_sx' => is_numeric($row['F'] ?? '') ? (int) $row['F'] : null,
                            'nam_sd' => is_numeric($row['G'] ?? '') ? (int) $row['G'] : null,
                            'so_luu_hanh' => trim($row['I'] ?? ''),
                            'hieuluc' => 1,
                        ]
                    );
                    $record->wasRecentlyCreated ? $inserted++ : $updated++;
                } catch (\Exception $e) {
                    $msg = $e->getMessage();
                    $errors[] = "Row " . ($i) . ": " . $msg;
                    $errorRows[] = ['row' => $i, 'data' => array_values($row), 'msg' => $msg];
                }
            }
            DB::commit();
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Import thất bại: ' . $e->getMessage()], 500);
        }

        return response()->json([
            'inserted' => $inserted,
            'updated' => $updated,
            'errors' => $errors,
            'error_rows' => $errorRows,
            'headers' => array_values($header),
        ]);
    }

    public function export(Request $request)
    {
        $isAdmin = auth()->user()->role === 'super_admin' || auth()->user()->role === 'org_admin';
        $query = $isAdmin && !auth()->user()->dm_cskcb_id
            ? DmThietBi::withoutGlobalScopes()
            : DmThietBi::query();

        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ten_tb', 'like', "%{$search}%")
                  ->orWhere('ky_hieu', 'like', "%{$search}%")
                  ->orWhere('ma_may', 'like', "%{$search}%");
            });
        }

        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['Tên TB', 'Ký hiệu', 'Công ty SX', 'Nước SX', 'Năm SX', 'Năm SD', 'Mã máy', 'Số LH', 'CSKCB', 'Hiệu lực'], null, 'A1');

        $r = 2;
        $query->orderBy('ten_tb')->lazy()->each(function ($row) use ($sheet, &$r) {
            $sheet->fromArray([
                $row->ten_tb, $row->ky_hieu, $row->congty_sx, $row->nuoc_sx,
                $row->nam_sx, $row->nam_sd, $row->ma_may, $row->so_luu_hanh,
                $row->cskcb, $row->hieuluc ? 1 : 0,
            ], null, "A{$r}");
            $r++;
        });

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'dm_thiet_bi_export.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public function template()
    {
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['CSKCB', 'Tên TB', 'Ký hiệu', 'Công ty SX', 'Nước SX', 'Năm SX', 'Năm SD', 'Mã máy', 'Số LH'], null, 'A1');
        $sheet->fromArray(['93007', 'Máy Xquang', 'UD150L-40E', 'Shimadzu-Corpratio', 'Nhật', 2005, 2005, 'XQ.1.93007.0162R84707', 'C.2005'], null, 'A2');
        $sheet->fromArray(['93007', 'Máy siêu âm', 'Orcheo', 'Sonoscanner', 'Pháp', 2019, 2019, 'SA.1.93007.XQ19081', 'B.2019'], null, 'A3');

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'mau_thiet_bi.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
