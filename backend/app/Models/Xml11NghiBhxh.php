<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class Xml11NghiBhxh extends Model
{
    use BelongsToOrganization;

    protected $table = 'xml11_nghi_bhxh';

    protected $fillable = [
        'dm_cskcb_id', 'import_id', 'MA_LK', 'SO_CT', 'SO_SERI', 'SO_KCB',
        'DON_VI', 'MA_BHXH', 'MA_THE_BHYT', 'CHAN_DOAN_RV', 'PP_DIEUTRI',
        'MA_DINH_CHI_THAI', 'NGUYENNHAN_DINHCHI', 'TUOI_THAI', 'SO_NGAY_NGHI',
        'TU_NGAY', 'DEN_NGAY', 'HO_TEN_CHA', 'HO_TEN_ME', 'MA_TTDV', 'MA_BS',
        'NGAY_CT', 'MA_THE_TAM', 'MAU_SO', 'DU_PHONG',
    ];

    public function importHistory()
    {
        return $this->belongsTo(ImportHistory::class, 'import_id');
    }
}
