<?php

namespace App\Http\Controllers;

use App\Models\Organization;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DmDonViController extends Controller
{
    public function index(Request $request)
    {
        $query = Organization::query();

        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ma', 'like', "%{$search}%")
                  ->orWhere('ten', 'like', "%{$search}%");
            });
        }

        if ($request->has('hoatdong')) {
            $query->where('hoatdong', $request->hoatdong);
        }

        return $query->orderBy('ma')->paginate($request->per_page ?? 20);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'ma' => 'required|string|max:10|unique:dm_cskcb,ma',
            'ten' => 'required|string|max:500',
            'ma_tuyen_ten' => 'nullable|string|max:10',
            'tuyen_bv' => 'nullable|integer|min:1|max:4',
            'phongkham_dkkv' => 'nullable|integer|min:0|max:1',
            'cap_chuyen_mon' => 'nullable|string|max:50',
            'hoatdong' => 'nullable|boolean',
            'checkml' => 'nullable|boolean',
        ]);

        $validated['hoatdong'] = $validated['hoatdong'] ?? 1;
        $record = Organization::create($validated);

        return response()->json($record, 201);
    }

    public function update(Request $request, $id)
    {
        $record = Organization::findOrFail($id);

        $validated = $request->validate([
            'ten' => 'sometimes|string|max:500',
            'ma_tuyen_ten' => 'nullable|string|max:10',
            'tuyen_bv' => 'nullable|integer|min:1|max:4',
            'phongkham_dkkv' => 'nullable|integer|min:0|max:1',
            'cap_chuyen_mon' => 'nullable|string|max:50',
            'hoatdong' => 'nullable|boolean',
            'checkml' => 'nullable|boolean',
        ]);

        $record->update($validated);

        return response()->json($record);
    }

    public function destroy($id)
    {
        $record = Organization::findOrFail($id);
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
                    $record = Organization::updateOrCreate(
                        ['ma' => $ma],
                        [
                            'ten' => $ten,
                            'ma_tuyen_ten' => trim($row['C'] ?? ''),
                            'tuyen_bv' => is_numeric($row['D'] ?? '') ? (int) $row['D'] : null,
                            'phongkham_dkkv' => is_numeric($row['E'] ?? '') ? (int) $row['E'] : null,
                            'cap_chuyen_mon' => trim($row['F'] ?? ''),
                            'hoatdong' => isset($row['G']) ? (int) $row['G'] : 1,
                            'checkml' => is_numeric($row['H'] ?? '') ? (int) $row['H'] : null,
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
        $query = Organization::query();
        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ma', 'like', "%{$search}%")
                  ->orWhere('ten', 'like', "%{$search}%");
            });
        }

        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['Mã', 'Tên đơn vị', 'Mã tuyến', 'Tuyến BV', 'PK ĐKKV', 'Cấp chuyên môn', 'Hoạt động', 'Check XML'], null, 'A1');

        $r = 2;
        $query->orderBy('ma')->lazy()->each(function ($row) use ($sheet, &$r) {
            $sheet->fromArray([
                $row->ma, $row->ten, $row->ma_tuyen_ten, $row->tuyen_bv,
                $row->phongkham_dkkv, $row->cap_chuyen_mon,
                $row->hoatdong ? 1 : 0, $row->checkml,
            ], null, "A{$r}");
            $r++;
        });

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'dm_donvi_export.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public function template()
    {
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['Mã', 'Tên đơn vị', 'Mã tuyến', 'Tuyến BV', 'PK ĐKKV', 'Cấp chuyên môn', 'Hoạt động', 'Check XML'], null, 'A1');
        $sheet->fromArray(['93101', 'YTCQ Cty TNHH Lạc Tỷ II', '93101', 4, 0, 'Cơ bản', 1, null], null, 'A2');
        $sheet->fromArray(['93103', 'BV Đại Học Võ Trường Toản', '93103', 3, 0, 'Cơ bản', 1, null], null, 'A3');

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'mau_donvi.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
