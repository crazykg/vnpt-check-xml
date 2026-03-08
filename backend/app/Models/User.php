<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasFactory, Notifiable, HasApiTokens;

    protected $fillable = [
        'dm_cskcb_id', 'role_id', 'name', 'ho_ten', 'email',
        'dien_thoai', 'password', 'is_active', 'last_login_at',
        'subscription_start', 'subscription_months', 'subscription_expires_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'subscription_start' => 'date',
            'subscription_expires_at' => 'date',
        ];
    }

    public function organization()
    {
        return $this->belongsTo(Organization::class, 'dm_cskcb_id');
    }

    public function role()
    {
        return $this->belongsTo(Role::class);
    }

    public function isSuperAdmin(): bool
    {
        return $this->role?->name === 'super_admin';
    }

    public function isOrgAdmin(): bool
    {
        return $this->role?->name === 'org_admin';
    }

    public function hasPermission(string $permission): bool
    {
        return $this->role?->permissions->contains('name', $permission) ?? false;
    }
}
