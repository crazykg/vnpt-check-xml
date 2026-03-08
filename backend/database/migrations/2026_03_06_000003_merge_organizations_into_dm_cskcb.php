<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Step 1: Alter dm_cskcb — add id + management columns
        if (!Schema::hasColumn('dm_cskcb', 'id')) {
            DB::statement('ALTER TABLE dm_cskcb DROP PRIMARY KEY');
            DB::statement('ALTER TABLE dm_cskcb ADD COLUMN id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST');
            DB::statement('ALTER TABLE dm_cskcb ADD UNIQUE INDEX idx_dm_cskcb_ma (ma)');
        }

        if (!Schema::hasColumn('dm_cskcb', 'dia_chi')) {
            DB::statement('ALTER TABLE dm_cskcb ADD COLUMN dia_chi VARCHAR(1024) NULL AFTER ten');
        }
        if (!Schema::hasColumn('dm_cskcb', 'dien_thoai')) {
            DB::statement('ALTER TABLE dm_cskcb ADD COLUMN dien_thoai VARCHAR(20) NULL AFTER dia_chi');
        }
        if (!Schema::hasColumn('dm_cskcb', 'email')) {
            DB::statement('ALTER TABLE dm_cskcb ADD COLUMN email VARCHAR(255) NULL AFTER dien_thoai');
        }
        if (!Schema::hasColumn('dm_cskcb', 'max_users')) {
            DB::statement("ALTER TABLE dm_cskcb ADD COLUMN max_users TINYINT UNSIGNED NOT NULL DEFAULT 15 AFTER email");
        }
        if (!Schema::hasColumn('dm_cskcb', 'subscription_plan')) {
            DB::statement("ALTER TABLE dm_cskcb ADD COLUMN subscription_plan ENUM('basic','standard','premium') NOT NULL DEFAULT 'basic' AFTER max_users");
        }
        if (!Schema::hasColumn('dm_cskcb', 'is_active')) {
            DB::statement("ALTER TABLE dm_cskcb ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER subscription_plan");
        }
        if (!Schema::hasColumn('dm_cskcb', 'settings')) {
            DB::statement('ALTER TABLE dm_cskcb ADD COLUMN settings JSON NULL AFTER is_active');
        }
        if (!Schema::hasColumn('dm_cskcb', 'created_at')) {
            DB::statement('ALTER TABLE dm_cskcb ADD COLUMN created_at TIMESTAMP NULL');
            DB::statement('ALTER TABLE dm_cskcb ADD COLUMN updated_at TIMESTAMP NULL');
        }

        // Step 2: Copy management data from organizations → dm_cskcb
        if (Schema::hasTable('organizations')) {
            DB::statement("
                UPDATE dm_cskcb d JOIN organizations o ON d.ma = o.ma_cskcb
                SET d.dia_chi = o.dia_chi, d.dien_thoai = o.dien_thoai, d.email = o.email,
                    d.max_users = o.max_users, d.subscription_plan = o.subscription_plan,
                    d.is_active = o.is_active, d.settings = o.settings,
                    d.created_at = o.created_at, d.updated_at = o.updated_at
            ");

            // Step 3: Drop users FK, remap organization_id, drop organizations
            $this->safeDropFK('users', 'users_organization_id_foreign');

            // Remap organization_id in all tables: organizations.id → dm_cskcb.id
            $tables = [
                'users',
                'xml1_tong_hop', 'xml2_thuoc', 'xml3_dvkt', 'xml4_cls',
                'xml5_dien_bien', 'xml6_hiv', 'xml7_ra_vien', 'xml8_tom_tat',
                'xml9_chung_sinh', 'xml10_nghi_duong', 'xml11_nghi_bhxh',
                'xml12_gdyk', 'xml13_chuyen_tuyen', 'xml14_kham_lai', 'xml15_lao',
                'import_history', 'check_errors',
                'dm_khoa_kcb', 'dm_giuong', 'dm_ttpt', 'dm_nhan_vien_yte',
            ];

            foreach ($tables as $table) {
                if (Schema::hasTable($table) && Schema::hasColumn($table, 'organization_id')) {
                    DB::statement("
                        UPDATE {$table} t
                        JOIN organizations o ON t.organization_id = o.id
                        JOIN dm_cskcb d ON d.ma = o.ma_cskcb
                        SET t.organization_id = d.id
                    ");
                }
            }

            // Step 4: Drop organizations table + add new FK on users
            Schema::dropIfExists('organizations');

            DB::statement('ALTER TABLE users ADD CONSTRAINT fk_users_dm_cskcb FOREIGN KEY (organization_id) REFERENCES dm_cskcb(id)');
        }
    }

    public function down(): void
    {
        // Recreate organizations table
        DB::statement("
            CREATE TABLE organizations (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                ma_cskcb VARCHAR(5) NOT NULL,
                ten VARCHAR(512) NOT NULL,
                dia_chi VARCHAR(1024) NULL,
                dien_thoai VARCHAR(20) NULL,
                email VARCHAR(255) NULL,
                max_users TINYINT UNSIGNED NOT NULL DEFAULT 15,
                subscription_plan ENUM('basic','standard','premium') NOT NULL DEFAULT 'basic',
                is_active TINYINT(1) NOT NULL DEFAULT 1,
                settings JSON NULL,
                created_at TIMESTAMP NULL,
                updated_at TIMESTAMP NULL
            )
        ");

        // Copy back from dm_cskcb where management data exists
        DB::statement("
            INSERT INTO organizations (ma_cskcb, ten, dia_chi, dien_thoai, email, max_users, subscription_plan, is_active, settings, created_at, updated_at)
            SELECT ma, ten, dia_chi, dien_thoai, email, max_users, subscription_plan, is_active, settings, created_at, updated_at
            FROM dm_cskcb
            WHERE subscription_plan != 'basic' OR is_active != 1
        ");

        // Drop FK on users, remove management columns from dm_cskcb, restore PK
        $this->safeDropFK('users', 'fk_users_dm_cskcb');

        Schema::table('dm_cskcb', function ($table) {
            $table->dropColumn(['dia_chi', 'dien_thoai', 'email', 'max_users', 'subscription_plan', 'is_active', 'settings', 'created_at', 'updated_at']);
        });

        // Note: Restoring exact organization_id mapping is not feasible in down().
        // The id column and idx_dm_cskcb_ma remain for safety.
    }

    private function safeDropFK(string $table, string $fkName): void
    {
        $fk = DB::selectOne(
            "SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND CONSTRAINT_NAME = ? AND CONSTRAINT_TYPE = 'FOREIGN KEY'",
            [$table, $fkName]
        );
        if ($fk) {
            DB::statement("ALTER TABLE {$table} DROP FOREIGN KEY {$fkName}");
        }
    }
};
