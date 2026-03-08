<?php

namespace App\Models;

use App\Traits\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class CheckError extends Model
{
    use BelongsToOrganization;

    protected $table = 'check_errors';
    public $timestamps = false;

    protected $fillable = [
        'dm_cskcb_id', 'import_id', 'ma_lk', 'ma_bn', 'ho_ten',
        'xml_type', 'rule_stt', 'ten_truong', 'loai_loi',
        'gia_tri', 'huong_sua', 'created_at',
    ];

    public function rule()
    {
        return $this->belongsTo(CheckRule::class, 'rule_stt', 'stt');
    }

    public function importHistory()
    {
        return $this->belongsTo(ImportHistory::class, 'import_id');
    }
}
