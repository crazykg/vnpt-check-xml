<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class DmNhanVienYte extends Model
{
    use BelongsToOrganization;

    protected $table = 'dm_nhan_vien_yte';

    protected $fillable = [
        'dm_cskcb_id', 'ma_loai_kcb', 'ma_khoa', 'ten_khoa', 'ma_bhxh', 'ho_ten', 'gioi_tinh', 'ngay_sinh', 'so_cccd',
        'chucdanh_nn', 'vi_tri', 'macchn', 'ngaycap_cchn', 'noicap_cchn', 'phamvi_cm', 'phamvi_cmbs', 'dvkt_khac', 'vb_phancong',
        'thoigian_dk', 'thoigian_ngay', 'thoigian_tuan', 'cskcb', 'cskcb_khac', 'cskcb_cgkt', 'qd_cgkt', 'tu_ngay', 'ma_dantoc', 'hieuluc',
        'created_by', 'updated_by',
    ];
}
