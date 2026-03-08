<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class DmKhoaKcb extends Model
{
    use BelongsToOrganization;

    protected $table = 'dm_khoa_kcb';

    protected $fillable = [
        'dm_cskcb_id', 'ma', 'ten', 'ma_cskcb', 'ma_loai_kcb',
        'ban_kham', 'giuong_pd', 'giuong_2015', 'giuong_tk',
        'giuong_hstc', 'giuong_hscc', 'ldlk', 'lien_khoa', 'den_ngay',
        'hieuluc', 'created_by', 'updated_by',
    ];
}
