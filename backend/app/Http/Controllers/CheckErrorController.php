<?php

namespace App\Http\Controllers;

use App\Models\CheckError;
use Illuminate\Http\Request;

class CheckErrorController extends Controller
{
    public function index(Request $request)
    {
        $query = CheckError::query();

        if ($s = $request->search) {
            $query->where(function ($q) use ($s) {
                $q->where('ma_lk', 'like', "%{$s}%")
                  ->orWhere('ma_bn', 'like', "%{$s}%")
                  ->orWhere('ho_ten', 'like', "%{$s}%");
            });
        }

        if ($v = $request->xml_type) {
            $query->where('xml_type', $v);
        }

        if ($v = $request->loai_loi) {
            $query->where('loai_loi', $v);
        }

        if ($v = $request->import_id) {
            $query->where('import_id', $v);
        }

        return $query->orderByDesc('id')->paginate($request->per_page ?? 25);
    }

    public function stats()
    {
        $query = CheckError::query();

        return response()->json([
            'total' => (clone $query)->count(),
            'ho_so_count' => (clone $query)->distinct()->count('ma_bn'),
            'by_category' => (clone $query)
                ->selectRaw('loai_loi, count(*) as cnt')
                ->groupBy('loai_loi')
                ->pluck('cnt', 'loai_loi'),
            'by_xml' => (clone $query)
                ->selectRaw('xml_type, count(*) as cnt')
                ->groupBy('xml_type')
                ->pluck('cnt', 'xml_type'),
        ]);
    }

    public function destroy($id)
    {
        $record = CheckError::findOrFail($id);
        $record->delete();

        return response()->json(['message' => 'Deleted']);
    }
}
