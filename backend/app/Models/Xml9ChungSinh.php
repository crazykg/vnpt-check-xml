<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class Xml9ChungSinh extends Model
{
    use BelongsToOrganization;

    protected $table = 'xml9_chung_sinh';

    protected $fillable = [
        'dm_cskcb_id', 'import_id', 'MA_LK', 'MA_BHXH_NND', 'MA_THE_NND',
        'HO_TEN_NND', 'NGAYSINH_NND', 'MA_DANTOC_NND', 'SO_CCCD_NND',
        'NGAYCAP_CCCD_NND', 'NOICAP_CCCD_NND', 'NOI_CU_TRU_NND', 'MA_QUOCTICH',
        'MATINH_CU_TRU', 'MAHUYEN_CU_TRU', 'MAXA_CU_TRU', 'HO_TEN_CHA',
        'MA_THE_TAM', 'HO_TEN_CON', 'GIOI_TINH_CON', 'SO_CON', 'LAN_SINH',
        'SO_CON_SONG', 'CAN_NANG_CON', 'NGAY_SINH_CON', 'NOI_SINH_CON',
        'TINH_TRANG_CON', 'SINHCON_PHAUTHUAT', 'SINHCON_DUOI32TUAN', 'GHI_CHU',
        'NGUOI_DO_DE', 'NGUOI_GHI_PHIEU', 'NGAY_CT', 'SO', 'QUYEN_SO',
        'MA_TTDV', 'DU_PHONG',
    ];

    public function importHistory()
    {
        return $this->belongsTo(ImportHistory::class, 'import_id');
    }
}
