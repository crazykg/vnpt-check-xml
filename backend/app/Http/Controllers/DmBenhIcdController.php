<?php

namespace App\Http\Controllers;

use App\Models\DmBenhIcd;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DmBenhIcdController extends Controller
{
    public function index(Request $request)
    {
        $query = DmBenhIcd::query();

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
            'ma' => 'required|string|max:10|unique:dm_benh_icd,ma',
            'ten' => 'required|string|max:500',
            'icd' => 'nullable|string|max:20',
            'vncode' => 'nullable|string|max:50',
            'benh_thong_ke' => 'nullable|integer',
            'benh_bcx' => 'nullable|integer',
            'ma_loai_benh_ly' => 'nullable|string|max:20',
            'ten_loai_benh_ly' => 'nullable|string|max:255',
            'ma_nhom_benh_ly' => 'nullable|string|max:20',
            'ten_nhom_benh_ly' => 'nullable|string|max:255',
            'hieuluc' => 'nullable|boolean',
        ]);

        $validated['hieuluc'] = $validated['hieuluc'] ?? 1;
        $record = DmBenhIcd::create($validated);

        return response()->json($record, 201);
    }

    public function update(Request $request, $ma)
    {
        $record = DmBenhIcd::findOrFail($ma);

        $validated = $request->validate([
            'ten' => 'sometimes|string|max:500',
            'icd' => 'nullable|string|max:20',
            'vncode' => 'nullable|string|max:50',
            'benh_thong_ke' => 'nullable|integer',
            'benh_bcx' => 'nullable|integer',
            'ma_loai_benh_ly' => 'nullable|string|max:20',
            'ten_loai_benh_ly' => 'nullable|string|max:255',
            'ma_nhom_benh_ly' => 'nullable|string|max:20',
            'ten_nhom_benh_ly' => 'nullable|string|max:255',
            'hieuluc' => 'nullable|boolean',
        ]);

        $record->update($validated);

        return response()->json($record);
    }

    public function destroy($ma)
    {
        $record = DmBenhIcd::findOrFail($ma);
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
                $ma = trim($row['A'] ?? '');
                $ten = trim($row['B'] ?? '');

                if (empty($ma) || empty($ten)) {
                    $msg = "ma or ten is empty";
                    $errors[] = "Row " . ($i) . ": " . $msg;
                    $errorRows[] = ['row' => $i, 'data' => array_values($row), 'msg' => $msg];
                    continue;
                }

                try {
                    $record = DmBenhIcd::updateOrCreate(
                        ['ma' => $ma],
                        [
                            'ten' => $ten,
                            'icd' => trim($row['D'] ?? ''),
                            'vncode' => trim($row['E'] ?? ''),
                            'benh_thong_ke' => is_numeric($row['F'] ?? '') ? (int) $row['F'] : null,
                            'benh_bcx' => is_numeric($row['G'] ?? '') ? (int) $row['G'] : null,
                            'ma_loai_benh_ly' => trim($row['H'] ?? ''),
                            'ten_loai_benh_ly' => trim($row['I'] ?? ''),
                            'ma_nhom_benh_ly' => trim($row['J'] ?? ''),
                            'ten_nhom_benh_ly' => trim($row['K'] ?? ''),
                            'hieuluc' => is_numeric($row['C'] ?? '') ? (int) $row['C'] : 1,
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
        $query = DmBenhIcd::query();
        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ma', 'like', "%{$search}%")
                  ->orWhere('ten', 'like', "%{$search}%");
            });
        }
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['Mã bệnh', 'Tên bệnh', 'Hoạt động', 'ICD', 'VNCode', 'Thống kê', 'BCX', 'Mã loại', 'Tên loại', 'Mã nhóm', 'Tên nhóm'], null, 'A1');

        $r = 2;
        $query->orderBy('ma')->lazy()->each(function ($row) use ($sheet, &$r) {
            $sheet->fromArray([
                $row->ma, $row->ten, $row->hieuluc ? 1 : 0, $row->icd, $row->vncode,
                $row->benh_thong_ke, $row->benh_bcx, $row->ma_loai_benh_ly,
                $row->ten_loai_benh_ly, $row->ma_nhom_benh_ly, $row->ten_nhom_benh_ly,
            ], null, "A{$r}");
            $r++;
        });

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'dm_benh_icd_export.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public function template()
    {
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['Mã bệnh', 'Tên bệnh', 'Hoạt động', 'ICD', 'VNCode', 'Thống kê', 'BCX', 'Mã loại', 'Tên loại', 'Mã nhóm', 'Tên nhóm'], null, 'A1');
        $sheet->fromArray(['1', 'Bệnh tả', 1, 'A00', '1', 1, 1, '1', 'Bệnh nhiễm khuẩn', '1', 'Nhiễm khuẩn đường ruột'], null, 'A2');
        $sheet->fromArray(['E11', 'Đái tháo đường type 2', 1, 'E11.9', '2', 1, 0, '2', 'Bệnh nội tiết', '2', 'Bệnh chuyển hóa'], null, 'A3');

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'mau_benh_icd.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
