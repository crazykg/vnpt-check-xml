<?php

namespace App\Http\Controllers;

use App\Models\DmKhoaKcb;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DmKhoaController extends Controller
{
    public function index(Request $request)
    {
        $query = DmKhoaKcb::query();

        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ma', 'like', "%{$search}%")
                  ->orWhere('ten', 'like', "%{$search}%");
            });
        }

        if ($request->has('hieuluc')) {
            $query->where('hieuluc', $request->hieuluc);
        }

        return $query->orderBy('ma')->paginate($request->per_page ?? 20);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'ma' => 'required|string|max:20',
            'ten' => 'required|string|max:255',
            'ma_cskcb' => 'nullable|string|max:10',
            'ma_loai_kcb' => 'nullable|string|max:10',
            'ban_kham' => 'nullable|integer|min:0',
            'giuong_pd' => 'nullable|integer|min:0',
            'giuong_2015' => 'nullable|integer|min:0',
            'giuong_tk' => 'nullable|integer|min:0',
            'giuong_hstc' => 'nullable|integer|min:0',
            'giuong_hscc' => 'nullable|integer|min:0',
            'ldlk' => 'nullable|integer|min:0',
            'lien_khoa' => 'nullable|string|max:50',
            'den_ngay' => 'nullable|string|max:20',
            'hieuluc' => 'nullable|boolean',
        ]);

        $validated['hieuluc'] = $validated['hieuluc'] ?? 1;
        $record = DmKhoaKcb::create($validated);

        return response()->json($record, 201);
    }

    public function update(Request $request, $id)
    {
        $record = DmKhoaKcb::findOrFail($id);

        $validated = $request->validate([
            'ma' => 'sometimes|string|max:20',
            'ten' => 'sometimes|string|max:255',
            'ma_cskcb' => 'nullable|string|max:10',
            'ma_loai_kcb' => 'nullable|string|max:10',
            'ban_kham' => 'nullable|integer|min:0',
            'giuong_pd' => 'nullable|integer|min:0',
            'giuong_2015' => 'nullable|integer|min:0',
            'giuong_tk' => 'nullable|integer|min:0',
            'giuong_hstc' => 'nullable|integer|min:0',
            'giuong_hscc' => 'nullable|integer|min:0',
            'ldlk' => 'nullable|integer|min:0',
            'lien_khoa' => 'nullable|string|max:50',
            'den_ngay' => 'nullable|string|max:20',
            'hieuluc' => 'nullable|boolean',
        ]);

        $record->update($validated);

        return response()->json($record);
    }

    public function destroy($id)
    {
        $record = DmKhoaKcb::findOrFail($id);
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
                $ma = trim($row['C'] ?? '');
                $ten = trim($row['D'] ?? '');
                $ma_cskcb = trim($row['A'] ?? '');
                $ma_loai_kcb = trim($row['B'] ?? '') ?: null;

                if (empty($ma) || empty($ten)) {
                    $msg = "MA_KHOA or TEN_KHOA is empty";
                    $errors[] = "Row " . ($i) . ": " . $msg;
                    $errorRows[] = ['row' => $i, 'data' => array_values($row), 'msg' => $msg];
                    continue;
                }

                try {
                    $record = DmKhoaKcb::withoutGlobalScope('organization')->updateOrCreate(
                        ['ma_cskcb' => $ma_cskcb, 'ma' => $ma, 'ma_loai_kcb' => $ma_loai_kcb],
                        [
                            'ten' => $ten,
                            'ban_kham' => is_numeric($row['E'] ?? '') ? (int) $row['E'] : null,
                            'giuong_pd' => is_numeric($row['F'] ?? '') ? (int) $row['F'] : null,
                            'giuong_2015' => is_numeric($row['G'] ?? '') ? (int) $row['G'] : null,
                            'giuong_tk' => is_numeric($row['H'] ?? '') ? (int) $row['H'] : null,
                            'giuong_hstc' => is_numeric($row['I'] ?? '') ? (int) $row['I'] : null,
                            'giuong_hscc' => is_numeric($row['J'] ?? '') ? (int) $row['J'] : null,
                            'ldlk' => is_numeric($row['K'] ?? '') ? (int) $row['K'] : null,
                            'lien_khoa' => trim($row['L'] ?? ''),
                            'den_ngay' => trim($row['M'] ?? ''),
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
        $query = DmKhoaKcb::query();
        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ma', 'like', "%{$search}%")
                  ->orWhere('ten', 'like', "%{$search}%");
            });
        }
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['MA_CSKCB', 'MA_LOAI_KCB', 'MA_KHOA', 'TEN_KHOA', 'BAN_KHAM', 'GIUONG_PD', 'GIUONG_2015', 'GIUONG_TK', 'GIUONG_HSTC', 'GIUONG_HSCC', 'LDLK', 'LIEN_KHOA', 'DEN_NGAY'], null, 'A1');

        $r = 2;
        $query->orderBy('ma')->lazy()->each(function ($row) use ($sheet, &$r) {
            $sheet->fromArray([
                $row->ma_cskcb, $row->ma_loai_kcb, $row->ma, $row->ten,
                $row->ban_kham, $row->giuong_pd, $row->giuong_2015, $row->giuong_tk,
                $row->giuong_hstc, $row->giuong_hscc, $row->ldlk,
                $row->lien_khoa, $row->den_ngay,
            ], null, "A{$r}");
            $r++;
        });

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'dm_khoa_export.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public function template()
    {
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['MA_CSKCB', 'MA_LOAI_KCB', 'MA_KHOA', 'TEN_KHOA', 'BAN_KHAM', 'GIUONG_PD', 'GIUONG_2015', 'GIUONG_TK', 'GIUONG_HSTC', 'GIUONG_HSCC', 'LDLK', 'LIEN_KHOA', 'DEN_NGAY'], null, 'A1');
        $sheet->fromArray(['93007', null, 'K4739', 'Khoa Xet nghiem - Chan doan hinh anh', null, null, null, null, null, null, 2, null, null], null, 'A2');
        $sheet->fromArray(['93007', '4', 'K44', 'Khoa Duoc - Vat tu va Trang thiet bi y te', null, null, null, null, null, null, 2, null, null], null, 'A3');
        $sheet->fromArray(['93008', '2', '02.03', 'Noi tong hop', null, 10, null, 10, null, null, 2, null, null], null, 'A4');

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'mau_khoa.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
