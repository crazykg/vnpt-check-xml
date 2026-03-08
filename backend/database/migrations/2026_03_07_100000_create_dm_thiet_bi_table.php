<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dm_thiet_bi', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('dm_cskcb_id')->nullable()->index();
            $table->string('cskcb', 10)->nullable()->index();
            $table->string('ten_tb', 500);
            $table->string('ky_hieu', 100)->nullable();
            $table->string('congty_sx', 255)->nullable();
            $table->string('nuoc_sx', 100)->nullable();
            $table->smallInteger('nam_sx')->nullable();
            $table->smallInteger('nam_sd')->nullable();
            $table->string('ma_may', 100)->nullable()->unique();
            $table->string('so_luu_hanh', 50)->nullable();
            $table->tinyInteger('hieuluc')->default(1);
            $table->timestamps();

            $table->index(['cskcb', 'ten_tb']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dm_thiet_bi');
    }
};
