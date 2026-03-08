<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('dm_khoa_kcb', function (Blueprint $table) {
            $table->string('ma_loai_kcb', 10)->nullable()->after('ma_cskcb');
            $table->unsignedSmallInteger('ban_kham')->nullable()->after('ma_loai_kcb');
            $table->unsignedSmallInteger('giuong_pd')->nullable()->after('ban_kham');
            $table->unsignedSmallInteger('giuong_2015')->nullable()->after('giuong_pd');
            $table->unsignedSmallInteger('giuong_tk')->nullable()->after('giuong_2015');
            $table->unsignedSmallInteger('giuong_hstc')->nullable()->after('giuong_tk');
            $table->unsignedSmallInteger('giuong_hscc')->nullable()->after('giuong_hstc');
            $table->unsignedSmallInteger('ldlk')->nullable()->after('giuong_hscc');
            $table->string('lien_khoa', 50)->nullable()->after('ldlk');
            $table->string('den_ngay', 20)->nullable()->after('lien_khoa');
        });
    }

    public function down(): void
    {
        Schema::table('dm_khoa_kcb', function (Blueprint $table) {
            $table->dropColumn(['ma_loai_kcb', 'ban_kham', 'giuong_pd', 'giuong_2015', 'giuong_tk', 'giuong_hstc', 'giuong_hscc', 'ldlk', 'lien_khoa', 'den_ngay']);
        });
    }
};
