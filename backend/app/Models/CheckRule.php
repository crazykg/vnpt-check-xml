<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CheckRule extends Model
{
    public $timestamps = false;
    public $incrementing = false;

    protected $table = 'check_rules';
    protected $primaryKey = 'stt';

    protected $fillable = [
        'stt', 'xml_type', 'ten_truong', 'mo_ta',
        'loai_kiem_tra', 'ap_dung_his', 'ap_dung_nhap', 'ap_dung_sau',
    ];

    protected $casts = [
        'ap_dung_his' => 'boolean',
        'ap_dung_nhap' => 'boolean',
        'ap_dung_sau' => 'boolean',
    ];
}
