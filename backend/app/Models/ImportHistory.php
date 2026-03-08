<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class ImportHistory extends Model
{
    use BelongsToOrganization;

    protected $table = 'import_history';

    protected $fillable = [
        'dm_cskcb_id', 'file_name', 'file_size', 'file_size_bytes', 'ngay_import',
        'so_ho_so', 'total_ho_so', 'thanh_cong', 'so_loi', 'xml_types',
        'ma_cskcb', 'nam_qt', 'thang_qt',
        'status', 'error_message',
    ];

    protected $casts = [
        'ngay_import' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'xml_types' => 'array',
    ];

    public function xml1Records()
    {
        return $this->hasMany(Xml1TongHop::class, 'import_id');
    }

    public function xml2Records()
    {
        return $this->hasMany(Xml2Thuoc::class, 'import_id');
    }

    public function xml3Records()
    {
        return $this->hasMany(Xml3Dvkt::class, 'import_id');
    }
}
