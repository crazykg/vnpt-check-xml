<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private array $tablesWithId = [
        'xml1_tong_hop', 'xml2_thuoc', 'xml3_dvkt', 'xml4_cls',
        'xml5_dien_bien', 'xml6_hiv', 'xml7_ra_vien', 'xml8_tom_tat',
        'xml9_chung_sinh', 'xml10_nghi_duong', 'xml11_nghi_bhxh',
        'xml12_gdyk', 'xml13_chuyen_tuyen', 'xml14_kham_lai', 'xml15_lao',
        'import_history', 'check_errors',
        'dm_giuong', 'dm_ttpt', 'dm_nhan_vien_yte',
    ];

    // dm_khoa_kcb has `ma` as PK, no `id` column
    private array $tablesWithoutId = [
        'dm_khoa_kcb',
    ];

    public function up(): void
    {
        // Add organization_id to tables that have `id` column (AFTER id)
        foreach ($this->tablesWithId as $table) {
            if (!$this->hasColumn($table, 'organization_id')) {
                DB::statement("ALTER TABLE `{$table}` ADD COLUMN `organization_id` INT UNSIGNED NULL AFTER `id`");
                DB::statement("ALTER TABLE `{$table}` ADD INDEX `idx_{$table}_org` (`organization_id`)");
            }
        }

        // Add organization_id to tables without `id` (FIRST position)
        foreach ($this->tablesWithoutId as $table) {
            if (!$this->hasColumn($table, 'organization_id')) {
                DB::statement("ALTER TABLE `{$table}` ADD COLUMN `organization_id` INT UNSIGNED NULL FIRST");
                DB::statement("ALTER TABLE `{$table}` ADD INDEX `idx_{$table}_org` (`organization_id`)");
            }
        }

        // Fix MA_LK uniqueness: need to drop FKs first, then change unique index
        // Step 1: Drop all FKs referencing xml1_tong_hop.MA_LK
        $fkTables = [
            'xml2_thuoc' => 'fk_xml2_xml1', 'xml3_dvkt' => 'fk_xml3_xml1',
            'xml4_cls' => 'fk_xml4_xml1', 'xml5_dien_bien' => 'fk_xml5_xml1',
            'xml6_hiv' => 'fk_xml6_xml1', 'xml7_ra_vien' => 'fk_xml7_xml1',
            'xml8_tom_tat' => 'fk_xml8_xml1', 'xml9_chung_sinh' => 'fk_xml9_xml1',
            'xml10_nghi_duong' => 'fk_xml10_xml1', 'xml11_nghi_bhxh' => 'fk_xml11_xml1',
            'xml13_chuyen_tuyen' => 'fk_xml13_xml1', 'xml14_kham_lai' => 'fk_xml14_xml1',
            'xml15_lao' => 'fk_xml15_xml1',
        ];
        foreach ($fkTables as $tbl => $fk) {
            $this->safeDropFK($tbl, $fk);
        }

        // Step 2: Drop old UNIQUE on MA_LK alone, add composite UNIQUE(organization_id, MA_LK)
        if ($this->hasIndex('xml1_tong_hop', 'idx_ma_lk')) {
            DB::statement("ALTER TABLE `xml1_tong_hop` DROP INDEX `idx_ma_lk`");
        }
        if (!$this->hasIndex('xml1_tong_hop', 'idx_org_ma_lk')) {
            DB::statement("ALTER TABLE `xml1_tong_hop` ADD UNIQUE INDEX `idx_org_ma_lk` (`organization_id`, `MA_LK`)");
        }

        // Note: MA_LK FKs intentionally NOT re-added.
        // Multi-tenant composite unique on (org_id, MA_LK) can't serve as FK target for MA_LK alone.
        // Referential integrity is already maintained via import_id FK (CASCADE) + application logic.

        // Add composite indexes for common multi-tenant queries (idempotent)
        $compositeIndexes = [
            ['xml1_tong_hop', 'idx_org_nam_thang', '(`organization_id`, `NAM_QT`, `THANG_QT`)'],
            ['xml1_tong_hop', 'idx_org_status', '(`organization_id`, `status`)'],
            ['xml1_tong_hop', 'idx_org_cskcb', '(`organization_id`, `MA_CSKCB`)'],
            ['xml2_thuoc', 'idx_org_xml2_ma_lk', '(`organization_id`, `MA_LK`)'],
            ['xml3_dvkt', 'idx_org_xml3_ma_lk', '(`organization_id`, `MA_LK`)'],
            ['import_history', 'idx_org_import_status', '(`organization_id`, `status`)'],
            ['import_history', 'idx_org_import_date', '(`organization_id`, `ngay_import`)'],
            ['check_errors', 'idx_org_errors_import', '(`organization_id`, `import_id`)'],
        ];

        foreach ($compositeIndexes as [$table, $name, $cols]) {
            if (!$this->hasIndex($table, $name)) {
                DB::statement("ALTER TABLE `{$table}` ADD INDEX `{$name}` {$cols}");
            }
        }
    }

    public function down(): void
    {
        // Remove composite indexes
        $indexes = [
            ['check_errors', 'idx_org_errors_import'],
            ['import_history', 'idx_org_import_date'],
            ['import_history', 'idx_org_import_status'],
            ['xml3_dvkt', 'idx_org_xml3_ma_lk'],
            ['xml2_thuoc', 'idx_org_xml2_ma_lk'],
            ['xml1_tong_hop', 'idx_org_cskcb'],
            ['xml1_tong_hop', 'idx_org_status'],
            ['xml1_tong_hop', 'idx_org_nam_thang'],
        ];
        foreach ($indexes as [$table, $name]) {
            $this->safeDropIndex($table, $name);
        }

        // Restore original MA_LK unique index
        $this->safeDropIndex('xml1_tong_hop', 'idx_org_ma_lk');
        DB::statement("ALTER TABLE `xml1_tong_hop` ADD UNIQUE INDEX `idx_ma_lk` (`MA_LK`)");

        // Remove organization_id from all tables
        $allTables = array_merge($this->tablesWithId, $this->tablesWithoutId);
        foreach ($allTables as $table) {
            if ($this->hasColumn($table, 'organization_id')) {
                $this->safeDropIndex($table, "idx_{$table}_org");
                DB::statement("ALTER TABLE `{$table}` DROP COLUMN `organization_id`");
            }
        }
    }

    private function hasColumn(string $table, string $column): bool
    {
        $result = DB::select(
            "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
            [$table, $column]
        );
        return !empty($result);
    }

    private function hasIndex(string $table, string $index): bool
    {
        $result = DB::select("SHOW INDEX FROM `{$table}` WHERE Key_name = ?", [$index]);
        return !empty($result);
    }

    private function safeDropIndex(string $table, string $index): void
    {
        if ($this->hasIndex($table, $index)) {
            DB::statement("ALTER TABLE `{$table}` DROP INDEX `{$index}`");
        }
    }

    private function safeDropFK(string $table, string $fk): void
    {
        $result = DB::select(
            "SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND CONSTRAINT_NAME = ? AND CONSTRAINT_TYPE = 'FOREIGN KEY'",
            [$table, $fk]
        );
        if (!empty($result)) {
            DB::statement("ALTER TABLE `{$table}` DROP FOREIGN KEY `{$fk}`");
        }
    }
};
