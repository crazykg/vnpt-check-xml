<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Drop current PRIMARY KEY on `ma`
        DB::statement('ALTER TABLE dm_khoa_kcb DROP PRIMARY KEY');

        // 2. Add auto-increment id as new PRIMARY KEY
        DB::statement('ALTER TABLE dm_khoa_kcb ADD COLUMN id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST');

        // 3. Allow ma to be nullable (for flexibility) and widen to 20
        DB::statement('ALTER TABLE dm_khoa_kcb MODIFY ma VARCHAR(20) NOT NULL');

        // 4. Widen ma_cskcb to 10
        DB::statement('ALTER TABLE dm_khoa_kcb MODIFY ma_cskcb VARCHAR(10) DEFAULT NULL');

        // 5. Add composite unique key: same cskcb + same khoa + same loai_kcb = unique
        Schema::table('dm_khoa_kcb', function (Blueprint $table) {
            $table->unique(['ma_cskcb', 'ma', 'ma_loai_kcb'], 'uk_cskcb_ma_loaikcb');
        });
    }

    public function down(): void
    {
        Schema::table('dm_khoa_kcb', function (Blueprint $table) {
            $table->dropUnique('uk_cskcb_ma_loaikcb');
        });

        DB::statement('ALTER TABLE dm_khoa_kcb DROP COLUMN id');
        DB::statement('ALTER TABLE dm_khoa_kcb ADD PRIMARY KEY (ma)');
        DB::statement('ALTER TABLE dm_khoa_kcb MODIFY ma VARCHAR(10) NOT NULL');
        DB::statement('ALTER TABLE dm_khoa_kcb MODIFY ma_cskcb VARCHAR(5) DEFAULT NULL');
    }
};
