<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $tables = [
        'users', 'xml1_tong_hop', 'xml2_thuoc', 'xml3_dvkt', 'xml4_cls',
        'xml5_dien_bien', 'xml6_hiv', 'xml7_ra_vien', 'xml8_tom_tat',
        'xml9_chung_sinh', 'xml10_nghi_duong', 'xml11_nghi_bhxh',
        'xml12_gdyk', 'xml13_chuyen_tuyen', 'xml14_kham_lai', 'xml15_lao',
        'import_history', 'check_errors',
        'dm_khoa_kcb', 'dm_giuong', 'dm_ttpt', 'dm_nhan_vien_yte',
    ];

    public function up(): void
    {
        // Step 1: Drop FK on users
        $this->safeDropFK('users', 'fk_users_dm_cskcb');

        // Step 2: Drop all indexes that reference organization_id
        foreach ($this->tables as $table) {
            if (!Schema::hasColumn($table, 'organization_id')) continue;

            $indexes = DB::select("SHOW INDEX FROM {$table} WHERE Column_name = 'organization_id'");
            $indexNames = array_unique(array_column($indexes, 'Key_name'));
            foreach ($indexNames as $idxName) {
                DB::statement("ALTER TABLE {$table} DROP INDEX `{$idxName}`");
            }
        }

        // Step 3: Rename column in all tables
        foreach ($this->tables as $table) {
            if (Schema::hasColumn($table, 'organization_id')) {
                DB::statement("ALTER TABLE {$table} RENAME COLUMN organization_id TO dm_cskcb_id");
            }
        }

        // Step 4: Recreate indexes with dm_cskcb_id
        // users
        DB::statement('CREATE INDEX idx_user_dm_cskcb ON users (dm_cskcb_id)');

        // xml1_tong_hop — multiple composite indexes
        DB::statement('CREATE UNIQUE INDEX idx_org_ma_lk ON xml1_tong_hop (dm_cskcb_id, MA_LK)');
        DB::statement('CREATE INDEX idx_xml1_tong_hop_org ON xml1_tong_hop (dm_cskcb_id)');
        DB::statement('CREATE INDEX idx_org_nam_thang ON xml1_tong_hop (dm_cskcb_id, NAM_QT, THANG_QT)');
        DB::statement('CREATE INDEX idx_org_status ON xml1_tong_hop (dm_cskcb_id, status)');
        DB::statement('CREATE INDEX idx_org_cskcb ON xml1_tong_hop (dm_cskcb_id, MA_CSKCB)');

        // xml2_thuoc
        DB::statement('CREATE INDEX idx_xml2_thuoc_org ON xml2_thuoc (dm_cskcb_id)');
        DB::statement('CREATE INDEX idx_org_xml2_ma_lk ON xml2_thuoc (dm_cskcb_id, MA_LK)');

        // xml3_dvkt
        DB::statement('CREATE INDEX idx_xml3_dvkt_org ON xml3_dvkt (dm_cskcb_id)');
        DB::statement('CREATE INDEX idx_org_xml3_ma_lk ON xml3_dvkt (dm_cskcb_id, MA_LK)');

        // xml4-xml15 — single column index each
        $simpleIndexTables = [
            'xml4_cls', 'xml5_dien_bien', 'xml6_hiv', 'xml7_ra_vien',
            'xml8_tom_tat', 'xml9_chung_sinh', 'xml10_nghi_duong', 'xml11_nghi_bhxh',
            'xml12_gdyk', 'xml13_chuyen_tuyen', 'xml14_kham_lai', 'xml15_lao',
        ];
        foreach ($simpleIndexTables as $t) {
            DB::statement("CREATE INDEX idx_{$t}_org ON {$t} (dm_cskcb_id)");
        }

        // import_history
        DB::statement('CREATE INDEX idx_import_history_org ON import_history (dm_cskcb_id)');
        DB::statement('CREATE INDEX idx_org_import_status ON import_history (dm_cskcb_id, status)');
        DB::statement('CREATE INDEX idx_org_import_date ON import_history (dm_cskcb_id, ngay_import)');

        // check_errors
        DB::statement('CREATE INDEX idx_check_errors_org ON check_errors (dm_cskcb_id)');
        DB::statement('CREATE INDEX idx_org_errors_import ON check_errors (dm_cskcb_id, import_id)');

        // dm tables
        DB::statement('CREATE INDEX idx_dm_khoa_kcb_org ON dm_khoa_kcb (dm_cskcb_id)');
        DB::statement('CREATE INDEX idx_dm_giuong_org ON dm_giuong (dm_cskcb_id)');
        DB::statement('CREATE INDEX idx_dm_ttpt_org ON dm_ttpt (dm_cskcb_id)');
        DB::statement('CREATE INDEX idx_dm_nhan_vien_yte_org ON dm_nhan_vien_yte (dm_cskcb_id)');

        // Step 5: Add FK back on users
        DB::statement('ALTER TABLE users ADD CONSTRAINT fk_users_dm_cskcb FOREIGN KEY (dm_cskcb_id) REFERENCES dm_cskcb(id)');
    }

    public function down(): void
    {
        // Drop FK
        $this->safeDropFK('users', 'fk_users_dm_cskcb');

        // Drop all indexes on dm_cskcb_id
        foreach ($this->tables as $table) {
            if (!Schema::hasColumn($table, 'dm_cskcb_id')) continue;
            $indexes = DB::select("SHOW INDEX FROM {$table} WHERE Column_name = 'dm_cskcb_id'");
            $indexNames = array_unique(array_column($indexes, 'Key_name'));
            foreach ($indexNames as $idxName) {
                DB::statement("ALTER TABLE {$table} DROP INDEX `{$idxName}`");
            }
        }

        // Rename back
        foreach ($this->tables as $table) {
            if (Schema::hasColumn($table, 'dm_cskcb_id')) {
                DB::statement("ALTER TABLE {$table} RENAME COLUMN dm_cskcb_id TO organization_id");
            }
        }

        // Recreate original indexes (simplified — just single column)
        foreach ($this->tables as $table) {
            if (Schema::hasColumn($table, 'organization_id')) {
                $idxName = "idx_{$table}_org";
                DB::statement("CREATE INDEX {$idxName} ON {$table} (organization_id)");
            }
        }

        // Re-add FK
        DB::statement('ALTER TABLE users ADD CONSTRAINT fk_users_dm_cskcb FOREIGN KEY (organization_id) REFERENCES dm_cskcb(id)');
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
