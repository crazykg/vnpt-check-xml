<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class DmTtpt extends Model
{
    use BelongsToOrganization;

    protected $table = 'dm_ttpt';

    protected $fillable = [
        'dm_cskcb_id', 'ma_tuong_duong', 'ten_dvkt_pheduyet', 'phan_loai_pttt', 'don_gia', 'cskcb', 'hieuluc',
        'created_by', 'updated_by',
    ];

    protected $casts = [
        'don_gia' => 'decimal:2',
        'phan_loai_pttt' => 'integer',
    ];
}
