<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class DmDvkt extends Model
{
    use BelongsToOrganization;

    protected $table = 'dm_dvkt';

    protected $fillable = [
        'dm_cskcb_id', 'loai', 'stt', 'ma_tuong_duong', 'ten_dvkt_pheduyet',
        'ten_dvkt_gia', 'phan_loai_pttt', 'don_gia', 'ghichu', 'quyet_dinh',
        'tungay', 'denngay', 'cskcb_cgkt', 'cskcb_cls', 'ma_cskcb',
        'hieuluc', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'don_gia' => 'decimal:2',
        'phan_loai_pttt' => 'integer',
    ];
}
