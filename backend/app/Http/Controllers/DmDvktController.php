<?php

namespace App\Http\Controllers;

use App\Models\DmDvkt;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DmDvktController extends Controller
{
    public function index(Request $request)
    {
        $query = DmDvkt::query();

        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ma_tuong_duong', 'like', "%{$search}%")
                  ->orWhere('ten_dvkt_pheduyet', 'like', "%{$search}%");
            });
        }

        if ($request->loai) {
            $query->where('loai', $request->loai);
        }

        if ($request->has('hieuluc')) {
            $query->where('hieuluc', $request->hieuluc);
        }

        if ($request->cskcb) {
            $query->where('ma_cskcb', $request->cskcb);
        }

        return $query->orderBy('loai')->orderBy('ma_tuong_duong')->paginate($request->per_page ?? 20);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'loai' => 'required|in:giuong,ttpt',
            'stt' => 'nullable|string|max:20',
            'ma_tuong_duong' => 'required|string|max:50',
            'ten_dvkt_pheduyet' => 'required|string|max:500',
            'ten_dvkt_gia' => 'nullable|string|max:500',
            'phan_loai_pttt' => 'nullable|integer|min:0|max:9',
            'don_gia' => 'nullable|numeric|min:0',
            'ghichu' => 'nullable|string|max:500',
            'quyet_dinh' => 'nullable|string|max:255',
            'tungay' => 'nullable|string|max:20',
            'denngay' => 'nullable|string|max:20',
            'cskcb_cgkt' => 'nullable|string|max:10',
            'cskcb_cls' => 'nullable|string|max:10',
            'ma_cskcb' => 'nullable|string|max:10',
            'hieuluc' => 'nullable|boolean',
        ]);

        $validated['hieuluc'] = $validated['hieuluc'] ?? 1;
        $record = DmDvkt::create($validated);

        return response()->json($record, 201);
    }

    public function update(Request $request, $id)
    {
        $record = DmDvkt::findOrFail($id);

        $validated = $request->validate([
            'loai' => 'sometimes|in:giuong,ttpt',
            'stt' => 'nullable|string|max:20',
            'ma_tuong_duong' => 'sometimes|string|max:50',
            'ten_dvkt_pheduyet' => 'sometimes|string|max:500',
            'ten_dvkt_gia' => 'nullable|string|max:500',
            'phan_loai_pttt' => 'nullable|integer|min:0|max:9',
            'don_gia' => 'nullable|numeric|min:0',
            'ghichu' => 'nullable|string|max:500',
            'quyet_dinh' => 'nullable|string|max:255',
            'tungay' => 'nullable|string|max:20',
            'denngay' => 'nullable|string|max:20',
            'cskcb_cgkt' => 'nullable|string|max:10',
            'cskcb_cls' => 'nullable|string|max:10',
            'ma_cskcb' => 'nullable|string|max:10',
            'hieuluc' => 'nullable|boolean',
        ]);

        $record->update($validated);

        return response()->json($record);
    }

    public function destroy($id)
    {
        $record = DmDvkt::findOrFail($id);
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
        $sheetCount = $spreadsheet->getSheetCount();

        $inserted = 0;
        $updated = 0;
        $errors = [];
        $errorRows = [];
        $allHeaders = [];

        DB::beginTransaction();
        try {
            // Process each sheet
            for ($s = 0; $s < $sheetCount; $s++) {
                $sheet = $spreadsheet->getSheet($s);
                $rows = $sheet->toArray(null, true, true, true);
                $header = array_shift($rows);

                if (empty($rows)) continue;

                if (empty($allHeaders)) $allHeaders = array_values($header);

                // Sheet 0 = Giường, Sheet 1+ = TT/PT
                $isGiuong = ($s === 0);
                $sheetName = $isGiuong ? 'Giường' : 'TT/PT';

                foreach ($rows as $i => $row) {
                    if ($isGiuong) {
                        $result = $this->importGiuongRow($row, $i, $errors, $errorRows, $sheetName);
                    } else {
                        $result = $this->importTtptRow($row, $i, $errors, $errorRows, $sheetName);
                    }

                    if ($result === 'inserted') $inserted++;
                    elseif ($result === 'updated') $updated++;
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
            'headers' => $allHeaders,
        ]);
    }

    private function importGiuongRow($row, $i, &$errors, &$errorRows, $sheetName): ?string
    {
        // A=MA_CSKCB, B=MA_TUONG_DUONG, C=TEN_DVKT_PHEDUYET, D=PHAN_LOAI_PTTT, E=DON_GIA,
        // F=GHICHU, G=QUYET_DINH, H=TUNGAY, I=DENNGAY, J=CSKCB_CGKT, K=CSKCB_CLS, L=HIEULUC
        $ma_cskcb = trim($row['A'] ?? '');
        $ma = trim($row['B'] ?? '');
        $ten = trim($row['C'] ?? '');

        if (empty($ma) || empty($ten)) {
            $msg = "MA_TUONG_DUONG or TEN_DVKT is empty";
            $errors[] = "Sheet $sheetName - Row " . ($i) . ": " . $msg;
            $errorRows[] = ['row' => $i, 'sheet' => $sheetName, 'data' => array_values($row), 'msg' => $msg];
            return null;
        }

        try {
            $record = DmDvkt::withoutGlobalScope('organization')->updateOrCreate(
                ['ma_cskcb' => $ma_cskcb, 'ma_tuong_duong' => $ma, 'loai' => 'giuong'],
                [
                    'ten_dvkt_pheduyet' => $ten,
                    'phan_loai_pttt' => is_numeric($row['D'] ?? '') ? (int) $row['D'] : null,
                    'don_gia' => is_numeric($row['E'] ?? '') ? $row['E'] : null,
                    'ghichu' => trim($row['F'] ?? ''),
                    'quyet_dinh' => trim($row['G'] ?? ''),
                    'tungay' => trim($row['H'] ?? ''),
                    'denngay' => trim($row['I'] ?? ''),
                    'cskcb_cgkt' => trim($row['J'] ?? ''),
                    'cskcb_cls' => trim($row['K'] ?? ''),
                    'hieuluc' => is_numeric($row['L'] ?? '') ? (int) $row['L'] : 1,
                ]
            );
            return $record->wasRecentlyCreated ? 'inserted' : 'updated';
        } catch (\Exception $e) {
            $msg = $e->getMessage();
            $errors[] = "Sheet $sheetName - Row " . ($i) . ": " . $msg;
            $errorRows[] = ['row' => $i, 'sheet' => $sheetName, 'data' => array_values($row), 'msg' => $msg];
            return null;
        }
    }

    private function importTtptRow($row, $i, &$errors, &$errorRows, $sheetName): ?string
    {
        // A=MA_CSKCB, B=MA_TUONG_DUONG, C=TEN_DVKT_PHEDUYET, D=PHAN_LOAI_PTTT, E=DON_GIA,
        // F=GHICHU, G=QUYET_DINH, H=TUNGAY, I=DENNGAY, J=CSKCB_CGKT, K=CSKCB_CLS, L=HIEULUC
        $ma_cskcb = trim($row['A'] ?? '');
        $ma = trim($row['B'] ?? '');
        $ten = trim($row['C'] ?? '');

        if (empty($ma) || empty($ten)) {
            $msg = "MA_TUONG_DUONG or TEN_DVKT is empty";
            $errors[] = "Sheet $sheetName - Row " . ($i) . ": " . $msg;
            $errorRows[] = ['row' => $i, 'sheet' => $sheetName, 'data' => array_values($row), 'msg' => $msg];
            return null;
        }

        try {
            $record = DmDvkt::withoutGlobalScope('organization')->updateOrCreate(
                ['ma_cskcb' => $ma_cskcb, 'ma_tuong_duong' => $ma, 'loai' => 'ttpt'],
                [
                    'ten_dvkt_pheduyet' => $ten,
                    'phan_loai_pttt' => is_numeric($row['D'] ?? '') ? (int) $row['D'] : null,
                    'don_gia' => is_numeric($row['E'] ?? '') ? $row['E'] : null,
                    'ghichu' => trim($row['F'] ?? ''),
                    'quyet_dinh' => trim($row['G'] ?? ''),
                    'tungay' => trim($row['H'] ?? ''),
                    'denngay' => trim($row['I'] ?? ''),
                    'cskcb_cgkt' => trim($row['J'] ?? ''),
                    'cskcb_cls' => trim($row['K'] ?? ''),
                    'hieuluc' => is_numeric($row['L'] ?? '') ? (int) $row['L'] : 1,
                ]
            );
            return $record->wasRecentlyCreated ? 'inserted' : 'updated';
        } catch (\Exception $e) {
            $msg = $e->getMessage();
            $errors[] = "Sheet $sheetName - Row " . ($i) . ": " . $msg;
            $errorRows[] = ['row' => $i, 'sheet' => $sheetName, 'data' => array_values($row), 'msg' => $msg];
            return null;
        }
    }

    public function export(Request $request)
    {
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();

        // Sheet 1: Giường
        $sheet1 = $spreadsheet->getActiveSheet();
        $sheet1->setTitle('Giường');
        $sheet1->fromArray(['MA_CSKCB', 'MA_TUONG_DUONG', 'TEN_DVKT_PHEDUYET', 'PHAN_LOAI_PTTT', 'DON_GIA', 'GHICHU', 'QUYET_DINH', 'TUNGAY', 'DENNGAY', 'CSKCB_CGKT', 'CSKCB_CLS', 'HIEULUC'], null, 'A1');

        $query1 = DmDvkt::where('loai', 'giuong');
        if ($request->search) {
            $search = $request->search;
            $query1->where(function ($q) use ($search) {
                $q->where('ma_tuong_duong', 'like', "%{$search}%")
                  ->orWhere('ten_dvkt_pheduyet', 'like', "%{$search}%");
            });
        }
        $r = 2;
        $query1->orderBy('ma_tuong_duong')->lazy()->each(function ($row) use ($sheet1, &$r) {
            $sheet1->fromArray([
                $row->ma_cskcb, $row->ma_tuong_duong, $row->ten_dvkt_pheduyet,
                $row->phan_loai_pttt, $row->don_gia, $row->ghichu, $row->quyet_dinh,
                $row->tungay, $row->denngay, $row->cskcb_cgkt, $row->cskcb_cls,
                $row->hieuluc ? 1 : 0,
            ], null, "A{$r}");
            $r++;
        });

        // Sheet 2: TT/PT
        $sheet2 = $spreadsheet->createSheet();
        $sheet2->setTitle('TT_PT');
        $sheet2->fromArray(['MA_CSKCB', 'MA_TUONG_DUONG', 'TEN_DVKT_PHEDUYET', 'PHAN_LOAI_PTTT', 'DON_GIA', 'GHICHU', 'QUYET_DINH', 'TUNGAY', 'DENNGAY', 'CSKCB_CGKT', 'CSKCB_CLS', 'HIEULUC'], null, 'A1');

        $query2 = DmDvkt::where('loai', 'ttpt');
        if ($request->search) {
            $search = $request->search;
            $query2->where(function ($q) use ($search) {
                $q->where('ma_tuong_duong', 'like', "%{$search}%")
                  ->orWhere('ten_dvkt_pheduyet', 'like', "%{$search}%");
            });
        }
        $r = 2;
        $query2->orderBy('ma_tuong_duong')->lazy()->each(function ($row) use ($sheet2, &$r) {
            $sheet2->fromArray([
                $row->ma_cskcb, $row->ma_tuong_duong, $row->ten_dvkt_pheduyet,
                $row->phan_loai_pttt, $row->don_gia, $row->ghichu, $row->quyet_dinh,
                $row->tungay, $row->denngay, $row->cskcb_cgkt, $row->cskcb_cls,
                $row->hieuluc ? 1 : 0,
            ], null, "A{$r}");
            $r++;
        });

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'dm_dvkt_export.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public function template()
    {
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();

        // Sheet 1: Giường
        $sheet1 = $spreadsheet->getActiveSheet();
        $sheet1->setTitle('Giường');
        $sheet1->fromArray(['MA_CSKCB', 'MA_TUONG_DUONG', 'TEN_DVKT_PHEDUYET', 'PHAN_LOAI_PTTT', 'DON_GIA', 'GHICHU', 'QUYET_DINH', 'TUNGAY', 'DENNGAY', 'CSKCB_CGKT', 'CSKCB_CLS', 'HIEULUC'], null, 'A1');
        $sheet1->fromArray(['93007', 'K02.HSCC', 'Giuong Hoi suc cap cuu - Khoa Hoi suc cap cuu', null, 364400, null, '20251210_277/NQ-HDND', '20260101', '20260630', null, null, null], null, 'A2');
        $sheet1->fromArray(['93007', 'K18.NO1', 'Giuong benh Noi khoa loai 1 - Khoa Noi Tim mach', null, 245000, null, '20251210_277/NQ-HDND', '20260101', '20260630', null, null, null], null, 'A3');

        // Sheet 2: TT/PT
        $sheet2 = $spreadsheet->createSheet();
        $sheet2->setTitle('TT_PT');
        $sheet2->fromArray(['MA_CSKCB', 'MA_TUONG_DUONG', 'TEN_DVKT_PHEDUYET', 'PHAN_LOAI_PTTT', 'DON_GIA', 'GHICHU', 'QUYET_DINH', 'TUNGAY', 'DENNGAY', 'CSKCB_CGKT', 'CSKCB_CLS', 'HIEULUC'], null, 'A1');
        $sheet2->fromArray(['93007', '10.1017.0533', 'Bo bot ong trong gay xuong banh che', 2, 167000, null, '20241210_58/NQ-HDND', '20250101', '20260630', null, null, 1], null, 'A2');
        $sheet2->fromArray(['93007', '08.0026.0222', 'Bo thuoc', 3, 57600, null, '20251210_277/NQ-HDND', '20260101', '20260630', null, null, 1], null, 'A3');

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'mau_dvkt.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
