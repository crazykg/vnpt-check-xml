<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('dm_benh_icd', function (Blueprint $table) {
            $table->string('icd', 20)->nullable()->after('ten');
            $table->string('vncode', 50)->nullable()->after('icd');
            $table->unsignedSmallInteger('benh_thong_ke')->nullable()->after('vncode');
            $table->unsignedSmallInteger('benh_bcx')->nullable()->after('benh_thong_ke');
            $table->string('ma_loai_benh_ly', 20)->nullable()->after('benh_bcx');
            $table->string('ten_loai_benh_ly', 255)->nullable()->after('ma_loai_benh_ly');
            $table->string('ma_nhom_benh_ly', 20)->nullable()->after('ten_loai_benh_ly');
            $table->string('ten_nhom_benh_ly', 255)->nullable()->after('ma_nhom_benh_ly');
        });
    }

    public function down(): void
    {
        Schema::table('dm_benh_icd', function (Blueprint $table) {
            $table->dropColumn(['icd', 'vncode', 'benh_thong_ke', 'benh_bcx', 'ma_loai_benh_ly', 'ten_loai_benh_ly', 'ma_nhom_benh_ly', 'ten_nhom_benh_ly']);
        });
    }
};
