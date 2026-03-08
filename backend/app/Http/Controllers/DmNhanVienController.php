<?php

namespace App\Http\Controllers;

use App\Models\DmNhanVienYte;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DmNhanVienController extends Controller
{
    /**
     * Parse date from various Excel formats to YYYYMMDD string.
     * Supports: "9/5/2022 0:00", "9/5/2022", "2022-09-05", "20220905", "05/09/2022", etc.
     */
    private function parseDate($val): string
    {
        $val = trim($val ?? '');
        if ($val === '') return '';

        // Already YYYYMMDD (8 digits)
        if (preg_match('/^\d{8}$/', $val)) return $val;

        // Remove time part like " 0:00" or " 00:00:00"
        $val = preg_replace('/\s+\d{1,2}:\d{2}(:\d{2})?$/', '', $val);

        // Try m/d/Y (US format from Excel: "9/5/2022")
        $d = \DateTime::createFromFormat('n/j/Y', $val);
        if ($d && $d->format('n/j/Y') === $val) return $d->format('Ymd');

        // Try d/m/Y ("05/09/2022")
        $d = \DateTime::createFromFormat('d/m/Y', $val);
        if ($d && $d->format('d/m/Y') === $val) return $d->format('Ymd');

        // Try Y-m-d ("2022-09-05")
        $d = \DateTime::createFromFormat('Y-m-d', $val);
        if ($d && $d->format('Y-m-d') === $val) return $d->format('Ymd');

        // Try Excel serial number (numeric)
        if (is_numeric($val) && (int) $val > 30000 && (int) $val < 60000) {
            $unix = \PhpOffice\PhpSpreadsheet\Shared\Date::excelToDateTimeObject((int) $val);
            return $unix->format('Ymd');
        }

        // Return as-is if no format matched
        return $val;
    }
    public function index(Request $request)
    {
        $authUser = $request->user();
        // Super admin bypasses global scope, others use it automatically
        $query = $authUser?->isSuperAdmin()
            ? DmNhanVienYte::withoutGlobalScopes()
            : DmNhanVienYte::query();

        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ho_ten', 'like', "%{$search}%")
                  ->orWhere('ma_bhxh', 'like', "%{$search}%")
                  ->orWhere('so_cccd', 'like', "%{$search}%");
            });
        }

        if ($request->has('hieuluc')) {
            $query->where('hieuluc', $request->hieuluc);
        }

        // Super admin can filter by cskcb
        if ($request->cskcb) {
            $query->where('cskcb', $request->cskcb);
        }

        if ($request->ma_khoa) {
            $query->where('ma_khoa', $request->ma_khoa);
        }

        return $query->orderBy('id')->paginate($request->per_page ?? 20);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'cskcb' => 'nullable|string|max:10',
            'ma_loai_kcb' => 'nullable|string|max:10',
            'ma_khoa' => 'nullable|string|max:10',
            'ten_khoa' => 'nullable|string|max:255',
            'ma_bhxh' => 'required|string|max:20|unique:dm_nhan_vien_yte,ma_bhxh',
            'ho_ten' => 'required|string|max:100',
            'gioi_tinh' => 'nullable|integer',
            'ngay_sinh' => 'nullable|string|max:20',
            'so_cccd' => 'nullable|string|max:20',
            'chucdanh_nn' => 'nullable|string|max:100',
            'vi_tri' => 'nullable|string|max:100',
            'macchn' => 'nullable|string|max:50',
            'ngaycap_cchn' => 'nullable|string|max:20',
            'noicap_cchn' => 'nullable|string|max:255',
            'phamvi_cm' => 'nullable|string|max:255',
            'phamvi_cmbs' => 'nullable|string|max:500',
            'dvkt_khac' => 'nullable|string|max:500',
            'vb_phancong' => 'nullable|string|max:255',
            'thoigian_dk' => 'nullable|string|max:20',
            'thoigian_ngay' => 'nullable|string|max:20',
            'thoigian_tuan' => 'nullable|string|max:20',
            'cskcb_khac' => 'nullable|string|max:10',
            'cskcb_cgkt' => 'nullable|string|max:10',
            'qd_cgkt' => 'nullable|string|max:100',
            'tu_ngay' => 'nullable|string|max:20',
            'ma_dantoc' => 'nullable|string|max:10',
            'hieuluc' => 'nullable|boolean',
        ]);

        $validated['hieuluc'] = $validated['hieuluc'] ?? 1;
        $record = DmNhanVienYte::create($validated);

        return response()->json($record, 201);
    }

    public function update(Request $request, $id)
    {
        $record = DmNhanVienYte::findOrFail($id);

        $validated = $request->validate([
            'cskcb' => 'nullable|string|max:10',
            'ma_loai_kcb' => 'nullable|string|max:10',
            'ma_khoa' => 'nullable|string|max:10',
            'ten_khoa' => 'nullable|string|max:255',
            'ma_bhxh' => 'sometimes|string|max:20|unique:dm_nhan_vien_yte,ma_bhxh,' . $id,
            'ho_ten' => 'sometimes|string|max:100',
            'gioi_tinh' => 'nullable|integer',
            'ngay_sinh' => 'nullable|string|max:20',
            'so_cccd' => 'nullable|string|max:20',
            'chucdanh_nn' => 'nullable|string|max:100',
            'vi_tri' => 'nullable|string|max:100',
            'macchn' => 'nullable|string|max:50',
            'ngaycap_cchn' => 'nullable|string|max:20',
            'noicap_cchn' => 'nullable|string|max:255',
            'phamvi_cm' => 'nullable|string|max:255',
            'phamvi_cmbs' => 'nullable|string|max:500',
            'dvkt_khac' => 'nullable|string|max:500',
            'vb_phancong' => 'nullable|string|max:255',
            'thoigian_dk' => 'nullable|string|max:20',
            'thoigian_ngay' => 'nullable|string|max:20',
            'thoigian_tuan' => 'nullable|string|max:20',
            'cskcb_khac' => 'nullable|string|max:10',
            'cskcb_cgkt' => 'nullable|string|max:10',
            'qd_cgkt' => 'nullable|string|max:100',
            'tu_ngay' => 'nullable|string|max:20',
            'ma_dantoc' => 'nullable|string|max:10',
            'hieuluc' => 'nullable|boolean',
        ]);

        $record->update($validated);

        return response()->json($record);
    }

    public function destroy($id)
    {
        $record = DmNhanVienYte::findOrFail($id);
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
                $maBhxh = trim($row['E'] ?? '');
                $hoTen = trim($row['F'] ?? '');

                if (empty($maBhxh) || empty($hoTen)) {
                    $msg = "ma_bhxh or ho_ten is empty";
                    $errors[] = "Row " . $i . ": " . $msg;
                    $errorRows[] = ['row' => $i, 'data' => array_values($row), 'ma_bhxh' => $maBhxh, 'ho_ten' => $hoTen, 'msg' => $msg];
                    continue;
                }

                try {
                    $record = DmNhanVienYte::withoutGlobalScope('organization')->updateOrCreate(
                        ['ma_bhxh' => $maBhxh],
                        [
                            'cskcb' => trim($row['A'] ?? ''),
                            'ma_loai_kcb' => trim($row['B'] ?? ''),
                            'ma_khoa' => trim($row['C'] ?? ''),
                            'ten_khoa' => trim($row['D'] ?? ''),
                            'ho_ten' => $hoTen,
                            'gioi_tinh' => is_numeric($row['G'] ?? '') ? (int) $row['G'] : null,
                            'ngay_sinh' => $this->parseDate($row['H'] ?? ''),
                            'so_cccd' => trim($row['I'] ?? ''),
                            'chucdanh_nn' => trim($row['J'] ?? ''),
                            'vi_tri' => trim($row['K'] ?? ''),
                            'macchn' => trim($row['L'] ?? ''),
                            'ngaycap_cchn' => $this->parseDate($row['M'] ?? ''),
                            'noicap_cchn' => trim($row['N'] ?? ''),
                            'phamvi_cm' => trim($row['O'] ?? ''),
                            'phamvi_cmbs' => trim($row['P'] ?? ''),
                            'dvkt_khac' => trim($row['Q'] ?? ''),
                            'vb_phancong' => trim($row['R'] ?? ''),
                            'thoigian_dk' => trim($row['S'] ?? ''),
                            'thoigian_ngay' => trim($row['T'] ?? ''),
                            'thoigian_tuan' => trim($row['U'] ?? ''),
                            'cskcb_khac' => trim($row['V'] ?? ''),
                            'cskcb_cgkt' => trim($row['W'] ?? ''),
                            'qd_cgkt' => trim($row['X'] ?? ''),
                            'tu_ngay' => $this->parseDate($row['Y'] ?? ''),
                            'ma_dantoc' => trim($row['Z'] ?? ''),
                            'hieuluc' => 1,
                        ]
                    );
                    $record->wasRecentlyCreated ? $inserted++ : $updated++;
                } catch (\Exception $e) {
                    $msg = $e->getMessage();
                    $errors[] = "Row " . $i . ": " . $msg;
                    $errorRows[] = ['row' => $i, 'data' => array_values($row), 'ma_bhxh' => $maBhxh, 'ho_ten' => $hoTen, 'msg' => $msg];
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
        $query = DmNhanVienYte::query();
        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ho_ten', 'like', "%{$search}%")
                  ->orWhere('ma_bhxh', 'like', "%{$search}%")
                  ->orWhere('so_cccd', 'like', "%{$search}%");
            });
        }
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['CSKCB', 'Mã loại KCB', 'Mã khoa', 'Tên khoa', 'Mã BHXH', 'Họ tên', 'Giới tính', 'Ngày sinh', 'Số CCCD', 'Chức danh NN', 'Vị trí', 'Mã CCHN', 'Ngày cấp CCHN', 'Nơi cấp CCHN', 'Phạm vi CM', 'Phạm vi CM BS', 'DVKT khác', 'Văn bản phân công', 'TG đăng ký', 'TG ngày', 'TG tuần', 'CSKCB khác', 'CSKCB CGKT', 'QĐ CGKT', 'Từ ngày', 'Mã dân tộc', 'Hiệu lực'], null, 'A1');

        $r = 2;
        $query->orderBy('id')->lazy()->each(function ($row) use ($sheet, &$r) {
            $sheet->fromArray([
                $row->cskcb, $row->ma_loai_kcb, $row->ma_khoa, $row->ten_khoa,
                $row->ma_bhxh, $row->ho_ten, $row->gioi_tinh, $row->ngay_sinh,
                $row->so_cccd, $row->chucdanh_nn, $row->vi_tri, $row->macchn,
                $row->ngaycap_cchn, $row->noicap_cchn, $row->phamvi_cm, $row->phamvi_cmbs,
                $row->dvkt_khac, $row->vb_phancong, $row->thoigian_dk, $row->thoigian_ngay,
                $row->thoigian_tuan, $row->cskcb_khac, $row->cskcb_cgkt, $row->qd_cgkt,
                $row->tu_ngay, $row->ma_dantoc, $row->hieuluc ? 1 : 0,
            ], null, "A{$r}");
            $r++;
        });

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'dm_nhanvien_export.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public function template()
    {
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['CSKCB', 'Mã loại KCB', 'Mã khoa', 'Tên khoa', 'Mã BHXH', 'Họ tên', 'Giới tính', 'Ngày sinh', 'Số CCCD', 'Chức danh NN', 'Vị trí', 'Mã CCHN', 'Ngày cấp CCHN', 'Nơi cấp CCHN', 'Phạm vi CM', 'Phạm vi CM BS', 'DVKT khác', 'Văn bản phân công', 'TG đăng ký', 'TG ngày', 'TG tuần', 'CSKCB khác', 'CSKCB CGKT', 'QĐ CGKT', 'Từ ngày', 'Mã dân tộc', 'Hiệu lực'], null, 'A1');
        $sheet->fromArray(['93007', '4', 'K0102', 'Khoa Khám - HSCC', '9315002062', 'Nguyễn Văn A', 1, '1980-01-13', '012345678901', '2', 'Vị trí A', '002624/CCHN', '2021-01-13', 'SYT tỉnh Hậu Giang', '201', 'Phạm vi CM BS', 'DVKT khác', 'VB phân công', '1', 'T20700-1530', 'T2', '93100', '93200', 'QĐ/123/2021', '20210901', '01', 1], null, 'A2');

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'mau_nhanvien.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
