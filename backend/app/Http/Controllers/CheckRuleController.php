<?php

namespace App\Http\Controllers;

use App\Models\CheckRule;
use Illuminate\Http\Request;

class CheckRuleController extends Controller
{
    public function index(Request $request)
    {
        $query = CheckRule::query();

        if ($s = $request->search) {
            $query->where(function ($q) use ($s) {
                $q->where('ten_truong', 'like', "%{$s}%")
                  ->orWhere('mo_ta', 'like', "%{$s}%");
            });
        }

        if ($v = $request->xml_type) {
            $query->where('xml_type', $v);
        }

        if ($v = $request->loai_kiem_tra) {
            $query->where('loai_kiem_tra', $v);
        }

        if ($request->mode === 'nhap') {
            $query->where('ap_dung_nhap', 1);
        }
        if ($request->mode === 'sau') {
            $query->where('ap_dung_sau', 1);
        }
        if ($request->mode === 'his') {
            $query->where('ap_dung_his', 1);
        }

        return $query->orderBy('stt')->paginate($request->per_page ?? 25);
    }

    public function stats(Request $request)
    {
        $query = CheckRule::query();

        if ($request->mode === 'nhap') {
            $query->where('ap_dung_nhap', 1);
        }
        if ($request->mode === 'sau') {
            $query->where('ap_dung_sau', 1);
        }
        if ($request->mode === 'his') {
            $query->where('ap_dung_his', 1);
        }

        return response()->json([
            'total' => (clone $query)->count(),
            'by_category' => (clone $query)
                ->selectRaw('loai_kiem_tra, count(*) as cnt')
                ->groupBy('loai_kiem_tra')
                ->pluck('cnt', 'loai_kiem_tra'),
            'by_xml' => (clone $query)
                ->selectRaw('xml_type, count(*) as cnt')
                ->groupBy('xml_type')
                ->pluck('cnt', 'xml_type'),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'stt' => 'required|integer|unique:check_rules,stt',
            'xml_type' => 'required|string|max:20',
            'ten_truong' => 'required|string|max:100',
            'mo_ta' => 'required|string|max:1000',
            'loai_kiem_tra' => 'required|in:blank,format,length,lookup,duplicate,invalid,logic,other',
            'ap_dung_his' => 'nullable|boolean',
            'ap_dung_nhap' => 'nullable|boolean',
            'ap_dung_sau' => 'nullable|boolean',
        ]);

        $validated['ap_dung_his'] = $validated['ap_dung_his'] ?? false;
        $validated['ap_dung_nhap'] = $validated['ap_dung_nhap'] ?? false;
        $validated['ap_dung_sau'] = $validated['ap_dung_sau'] ?? false;

        $record = CheckRule::create($validated);

        return response()->json($record, 201);
    }

    public function update(Request $request, $stt)
    {
        $record = CheckRule::findOrFail($stt);

        $validated = $request->validate([
            'xml_type' => 'sometimes|string|max:20',
            'ten_truong' => 'sometimes|string|max:100',
            'mo_ta' => 'sometimes|string|max:1000',
            'loai_kiem_tra' => 'sometimes|in:blank,format,length,lookup,duplicate,invalid,logic,other',
            'ap_dung_his' => 'nullable|boolean',
            'ap_dung_nhap' => 'nullable|boolean',
            'ap_dung_sau' => 'nullable|boolean',
        ]);

        $record->update($validated);

        return response()->json($record);
    }

    public function destroy($stt)
    {
        $record = CheckRule::findOrFail($stt);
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

        foreach ($rows as $i => $row) {
            $stt = trim($row['A'] ?? '');
            $xmlType = trim($row['B'] ?? '');
            $tenTruong = trim($row['C'] ?? '');
            $moTa = trim($row['D'] ?? '');
            $loaiKiemTra = strtolower(trim($row['E'] ?? ''));

            if (empty($stt) || empty($xmlType) || empty($tenTruong)) {
                $errors[] = "Row " . ($i) . ": stt, xml_type or ten_truong is empty";
                continue;
            }

            if (!in_array($loaiKiemTra, ['blank', 'format', 'length', 'lookup', 'duplicate', 'invalid', 'logic', 'other'])) {
                $errors[] = "Row " . ($i) . ": invalid loai_kiem_tra '{$loaiKiemTra}'";
                continue;
            }

            $exists = CheckRule::find((int) $stt);
            CheckRule::updateOrCreate(
                ['stt' => (int) $stt],
                [
                    'xml_type' => $xmlType,
                    'ten_truong' => $tenTruong,
                    'mo_ta' => $moTa,
                    'loai_kiem_tra' => $loaiKiemTra,
                    'ap_dung_his' => isset($row['F']) ? (bool) (int) $row['F'] : false,
                    'ap_dung_nhap' => isset($row['G']) ? (bool) (int) $row['G'] : false,
                    'ap_dung_sau' => isset($row['H']) ? (bool) (int) $row['H'] : false,
                ]
            );

            $exists ? $updated++ : $inserted++;
        }

        return response()->json([
            'inserted' => $inserted,
            'updated' => $updated,
            'errors' => $errors,
        ]);
    }
}
