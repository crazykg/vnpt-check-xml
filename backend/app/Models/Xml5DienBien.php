<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class Xml5DienBien extends Model
{
    use BelongsToOrganization;

    protected $table = 'xml5_dien_bien';

    protected $fillable = [
        'dm_cskcb_id', 'import_id', 'MA_LK', 'STT', 'DIEN_BIEN_LS',
        'GIAI_DOAN_BENH', 'HOI_CHAN', 'PHAU_THUAT', 'THOI_DIEM_DBLS',
        'NGUOI_THUC_HIEN', 'DU_PHONG',
    ];

    public function importHistory()
    {
        return $this->belongsTo(ImportHistory::class, 'import_id');
    }
}
