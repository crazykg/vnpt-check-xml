<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('dm_cskcb', function (Blueprint $table) {
            $table->string('ma', 10)->change();
            $table->string('ma_tuyen_ten', 10)->nullable()->after('ten');
            $table->tinyInteger('tuyen_bv')->nullable()->after('ma_tuyen_ten');
            $table->tinyInteger('phongkham_dkkv')->nullable()->after('tuyen_bv');
            $table->string('cap_chuyen_mon', 50)->nullable()->after('phongkham_dkkv');
            $table->tinyInteger('hoatdong')->default(1)->after('cap_chuyen_mon');
            $table->tinyInteger('checkml')->nullable()->after('hoatdong');
        });
    }

    public function down(): void
    {
        Schema::table('dm_cskcb', function (Blueprint $table) {
            $table->string('ma', 5)->change();
            $table->dropColumn(['ma_tuyen_ten', 'tuyen_bv', 'phongkham_dkkv', 'cap_chuyen_mon', 'hoatdong', 'checkml']);
        });
    }
};
