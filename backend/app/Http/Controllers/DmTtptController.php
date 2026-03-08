<?php

namespace App\Http\Controllers;

use App\Models\DmTtpt;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DmTtptController extends Controller
{
    public function index(Request $request)
    {
        $authUser = $request->user();
        // Super admin bypasses global scope, others use it automatically
        $query = $authUser?->isSuperAdmin()
            ? DmTtpt::withoutGlobalScopes()
            : DmTtpt::query();

        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ma_tuong_duong', 'like', "%{$search}%")
                  ->orWhere('ten_dvkt_pheduyet', 'like', "%{$search}%");
            });
        }

        // Super admin can filter by cskcb
        if ($request->cskcb) {
            $query->where('cskcb', $request->cskcb);
        }

        if ($request->has('hieuluc')) {
            $query->where('hieuluc', $request->hieuluc);
        }

        return $query->orderBy('id')->paginate($request->per_page ?? 20);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'ma_tuong_duong' => 'required|string|max:50',
            'ten_dvkt_pheduyet' => 'required|string|max:255',
            'phan_loai_pttt' => 'nullable|integer|min:0|max:9',
            'don_gia' => 'nullable|numeric|min:0',
            'cskcb' => 'nullable|string|max:10',
            'hieuluc' => 'nullable|boolean',
        ]);

        $validated['hieuluc'] = $validated['hieuluc'] ?? 1;
        $record = DmTtpt::create($validated);

        return response()->json($record, 201);
    }

    public function update(Request $request, $id)
    {
        $record = DmTtpt::findOrFail($id);

        $validated = $request->validate([
            'ma_tuong_duong' => 'sometimes|string|max:50',
            'ten_dvkt_pheduyet' => 'sometimes|string|max:255',
            'phan_loai_pttt' => 'nullable|integer|min:0|max:9',
            'don_gia' => 'nullable|numeric|min:0',
            'cskcb' => 'nullable|string|max:10',
            'hieuluc' => 'nullable|boolean',
        ]);

        $record->update($validated);

        return response()->json($record);
    }

    public function destroy($id)
    {
        $record = DmTtpt::findOrFail($id);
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

        DB::beginTransaction();
        try {
            foreach ($rows as $i => $row) {
                $ma = trim($row['A'] ?? '');
                $ten = trim($row['B'] ?? '');

                if (empty($ma) || empty($ten)) {
                    $errors[] = "Row " . ($i + 2) . ": ma_tuong_duong or ten is empty";
                    continue;
                }

                $record = DmTtpt::withoutGlobalScope('organization')->updateOrCreate(
                    ['ma_tuong_duong' => $ma, 'cskcb' => trim($row['E'] ?? '')],
                    [
                        'ten_dvkt_pheduyet' => $ten,
                        'phan_loai_pttt' => is_numeric($row['C'] ?? '') ? (int) $row['C'] : null,
                        'don_gia' => is_numeric($row['D'] ?? '') ? $row['D'] : 0,
                        'hieuluc' => isset($row['F']) ? (int) $row['F'] : 1,
                    ]
                );

                $record->wasRecentlyCreated ? $inserted++ : $updated++;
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
        ]);
    }

    public function export(Request $request)
    {
        $query = DmTtpt::query();
        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ma_tuong_duong', 'like', "%{$search}%")
                  ->orWhere('ten_dvkt_pheduyet', 'like', "%{$search}%");
            });
        }
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['Mã tương đương', 'Tên DVKT', 'Phân loại PTTT', 'Đơn giá', 'CSKCB', 'Hiệu lực'], null, 'A1');

        $r = 2;
        $query->orderBy('id')->lazy()->each(function ($row) use ($sheet, &$r) {
            $sheet->fromArray([$row->ma_tuong_duong, $row->ten_dvkt_pheduyet, $row->phan_loai_pttt, $row->don_gia, $row->cskcb, $row->hieuluc ? 1 : 0], null, "A{$r}");
            $r++;
        });

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'dm_ttpt_export.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public function template()
    {
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['Mã tương đương', 'Tên DVKT', 'Phân loại PTTT', 'Đơn giá', 'CSKCB', 'Hiệu lực'], null, 'A1');
        $sheet->fromArray(['10.1017.0533', 'Bó bột ống trong gãy xương bánh chè', 2, 167000, '93007', 1], null, 'A2');
        $sheet->fromArray(['08.0026.0222', 'Bó thuốc', 3, 57600, '93007', 1], null, 'A3');

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'mau_ttpt.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
