<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Traits\BelongsToOrganization;

class DmThietBi extends Model
{
    use BelongsToOrganization;

    protected $table = 'dm_thiet_bi';

    protected $fillable = [
        'cskcb', 'ten_tb', 'ky_hieu', 'congty_sx', 'nuoc_sx',
        'nam_sx', 'nam_sd', 'ma_may', 'so_luu_hanh', 'hieuluc',
    ];

    protected $casts = [
        'hieuluc' => 'boolean',
    ];
}
