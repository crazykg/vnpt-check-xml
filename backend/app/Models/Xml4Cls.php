<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class Xml4Cls extends Model
{
    use BelongsToOrganization;

    protected $table = 'xml4_cls';

    protected $fillable = [
        'dm_cskcb_id', 'import_id', 'MA_LK', 'STT', 'MA_DICH_VU', 'MA_CHI_SO',
        'TEN_CHI_SO', 'GIA_TRI', 'DON_VI_DO', 'MO_TA', 'KET_LUAN', 'NGAY_KQ',
        'MA_BS_DOC_KQ', 'MA_MAY', 'DU_PHONG',
    ];

    public function importHistory()
    {
        return $this->belongsTo(ImportHistory::class, 'import_id');
    }
}
