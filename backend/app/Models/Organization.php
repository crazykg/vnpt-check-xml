<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Organization extends Model
{
    protected $table = 'dm_cskcb';

    protected $fillable = [
        'ma', 'ten', 'ma_tuyen_ten', 'tuyen_bv', 'phongkham_dkkv',
        'cap_chuyen_mon', 'hoatdong', 'checkml',
        'dia_chi', 'dien_thoai', 'email',
        'max_users', 'subscription_plan', 'is_active', 'settings',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'settings' => 'array',
    ];

    // Backward-compatible accessor for code that uses $org->ma_cskcb
    public function getMaCskcbAttribute()
    {
        return $this->ma;
    }

    public function users()
    {
        return $this->hasMany(User::class, 'dm_cskcb_id');
    }

    public function imports()
    {
        return $this->hasMany(ImportHistory::class, 'dm_cskcb_id');
    }
}
