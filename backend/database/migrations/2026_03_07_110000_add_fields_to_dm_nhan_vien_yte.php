<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('dm_nhan_vien_yte', function (Blueprint $table) {
            $table->string('ma_loai_kcb', 10)->nullable()->after('dm_cskcb_id');
            $table->string('ngay_sinh', 20)->nullable()->after('gioi_tinh');
            $table->string('vi_tri', 100)->nullable()->after('chucdanh_nn');
            $table->string('phamvi_cmbs', 500)->nullable()->after('phamvi_cm');
            $table->string('dvkt_khac', 500)->nullable()->after('phamvi_cmbs');
            $table->string('vb_phancong', 255)->nullable()->after('dvkt_khac');
            $table->string('cskcb_khac', 10)->nullable()->after('cskcb');
            $table->string('cskcb_cgkt', 10)->nullable()->after('cskcb_khac');
            $table->string('qd_cgkt', 100)->nullable()->after('cskcb_cgkt');
            $table->string('tu_ngay', 20)->nullable()->after('qd_cgkt');
            $table->string('ma_dantoc', 10)->nullable()->after('tu_ngay');
        });
    }

    public function down(): void
    {
        Schema::table('dm_nhan_vien_yte', function (Blueprint $table) {
            $table->dropColumn(['ma_loai_kcb', 'ngay_sinh', 'vi_tri', 'phamvi_cmbs', 'dvkt_khac', 'vb_phancong', 'cskcb_khac', 'cskcb_cgkt', 'qd_cgkt', 'tu_ngay', 'ma_dantoc']);
        });
    }
};
