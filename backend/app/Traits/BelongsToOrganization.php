<?php

namespace App\Traits;

use Illuminate\Database\Eloquent\Builder;

trait BelongsToOrganization
{
    protected static function bootBelongsToOrganization(): void
    {
        // Auto-filter queries by authenticated user's organization
        static::addGlobalScope('organization', function (Builder $builder) {
            if (auth()->check() && ($orgId = auth()->user()->dm_cskcb_id)) {
                $builder->where($builder->getModel()->getTable() . '.dm_cskcb_id', $orgId);
            }
        });

        // Auto-set dm_cskcb_id when creating a new record
        static::creating(function ($model) {
            if (!$model->dm_cskcb_id && auth()->check()) {
                $model->dm_cskcb_id = auth()->user()->dm_cskcb_id;
            }
        });
    }

    public function organization()
    {
        return $this->belongsTo(\App\Models\Organization::class, 'dm_cskcb_id');
    }
}
