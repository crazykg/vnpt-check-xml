<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dm_dvkt', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('dm_cskcb_id')->nullable();
            $table->string('loai', 10)->default('ttpt')->comment('giuong or ttpt');
            $table->string('stt', 20)->nullable();
            $table->string('ma_tuong_duong', 50)->nullable();
            $table->string('ten_dvkt_pheduyet', 500)->nullable();
            $table->string('ten_dvkt_gia', 500)->nullable();
            $table->unsignedSmallInteger('phan_loai_pttt')->nullable();
            $table->decimal('don_gia', 15, 2)->nullable();
            $table->string('ghichu', 500)->nullable();
            $table->string('quyet_dinh', 255)->nullable();
            $table->string('tungay', 20)->nullable();
            $table->string('denngay', 20)->nullable();
            $table->string('cskcb_cgkt', 10)->nullable();
            $table->string('cskcb_cls', 10)->nullable();
            $table->string('ma_cskcb', 10)->nullable();
            $table->boolean('hieuluc')->default(true);
            $table->datetime('created_at')->useCurrent();
            $table->datetime('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->string('created_by', 100)->nullable();
            $table->string('updated_by', 100)->nullable();

            $table->index('dm_cskcb_id', 'idx_dm_dvkt_org');
            $table->index('loai', 'idx_dm_dvkt_loai');
            $table->index('ma_tuong_duong', 'idx_dm_dvkt_ma');
        });

        // Migrate data from dm_giuong
        if (Schema::hasTable('dm_giuong')) {
            DB::statement("
                INSERT INTO dm_dvkt (dm_cskcb_id, loai, ma_tuong_duong, ten_dvkt_pheduyet, don_gia, ma_cskcb, hieuluc, created_at, updated_at, created_by, updated_by)
                SELECT dm_cskcb_id, 'giuong', ma_tuong_duong, ten_dvkt_pheduyet, don_gia, cskcb, hieuluc, created_at, updated_at, created_by, updated_by
                FROM dm_giuong
            ");
        }

        // Migrate data from dm_ttpt
        if (Schema::hasTable('dm_ttpt')) {
            DB::statement("
                INSERT INTO dm_dvkt (dm_cskcb_id, loai, ma_tuong_duong, ten_dvkt_pheduyet, phan_loai_pttt, don_gia, ma_cskcb, hieuluc, created_at, updated_at, created_by, updated_by)
                SELECT dm_cskcb_id, 'ttpt', ma_tuong_duong, ten_dvkt_pheduyet, phan_loai_pttt, don_gia, cskcb, hieuluc, created_at, updated_at, created_by, updated_by
                FROM dm_ttpt
            ");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('dm_dvkt');
    }
};
