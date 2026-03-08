<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class Xml2Thuoc extends Model
{
    use BelongsToOrganization;

    protected $table = 'xml2_thuoc';

    protected $fillable = [
        'dm_cskcb_id', 'import_id', 'MA_LK', 'STT', 'MA_THUOC', 'MA_PP_CHEBIEN', 'MA_CSKCB_THUOC',
        'MA_NHOM', 'TEN_THUOC', 'DON_VI_TINH', 'HAM_LUONG', 'DUONG_DUNG',
        'DANG_BAO_CHE', 'LIEU_DUNG', 'CACH_DUNG', 'SO_DANG_KY', 'TT_THAU',
        'PHAM_VI', 'TYLE_TT_BH', 'SO_LUONG', 'DON_GIA', 'THANH_TIEN_BV',
        'THANH_TIEN_BH', 'T_NGUONKHAC_NSNN', 'T_NGUONKHAC_VTNN', 'T_NGUONKHAC_VTTN',
        'T_NGUONKHAC_CL', 'T_NGUONKHAC', 'MUC_HUONG', 'T_BNTT', 'T_BNCCT', 'T_BHTT',
        'MA_KHOA', 'MA_BAC_SI', 'MA_DICH_VU', 'NGAY_YL', 'NGAY_TH_YL',
        'MA_PTTT', 'NGUON_CTRA', 'VET_THUONG_TP', 'DU_PHONG',
    ];

    public function importHistory()
    {
        return $this->belongsTo(ImportHistory::class, 'import_id');
    }
}
