<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DmBenhIcd extends Model
{
    protected $table = 'dm_benh_icd';
    protected $primaryKey = 'ma';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'ma', 'ten', 'icd', 'vncode', 'benh_thong_ke', 'benh_bcx',
        'ma_loai_benh_ly', 'ten_loai_benh_ly', 'ma_nhom_benh_ly', 'ten_nhom_benh_ly',
        'hieuluc', 'created_by', 'updated_by',
    ];
}
