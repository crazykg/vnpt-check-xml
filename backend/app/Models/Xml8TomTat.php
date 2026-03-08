<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class Xml8TomTat extends Model
{
    use BelongsToOrganization;

    protected $table = 'xml8_tom_tat';

    protected $fillable = [
        'dm_cskcb_id', 'import_id', 'MA_LK', 'MA_LOAI_KCB', 'HO_TEN_CHA',
        'HO_TEN_ME', 'NGUOI_GIAM_HO', 'DON_VI', 'NGAY_VAO', 'NGAY_RA',
        'CHAN_DOAN_VAO', 'CHAN_DOAN_RV', 'QT_BENHLY', 'TOMTAT_KQ', 'PP_DIEUTRI',
        'NGAY_SINHCON', 'NGAY_CONCHET', 'SO_CONCHET', 'KET_QUA_DTRI', 'GHI_CHU',
        'MA_TTDV', 'NGAY_CT', 'MA_THE_TAM', 'DU_PHONG',
    ];

    public function importHistory()
    {
        return $this->belongsTo(ImportHistory::class, 'import_id');
    }
}
