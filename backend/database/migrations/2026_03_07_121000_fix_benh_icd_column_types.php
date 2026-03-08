<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('dm_benh_icd', function (Blueprint $table) {
            $table->unsignedSmallInteger('benh_thong_ke')->nullable()->change();
            $table->unsignedSmallInteger('benh_bcx')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('dm_benh_icd', function (Blueprint $table) {
            $table->tinyInteger('benh_thong_ke')->nullable()->change();
            $table->tinyInteger('benh_bcx')->nullable()->change();
        });
    }
};
