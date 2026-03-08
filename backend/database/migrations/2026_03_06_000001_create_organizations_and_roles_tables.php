<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Organizations (đơn vị y tế)
        Schema::create('organizations', function (Blueprint $table) {
            $table->increments('id');
            $table->string('ma_cskcb', 5)->unique();
            $table->string('ten', 500);
            $table->string('dia_chi', 1024)->nullable();
            $table->string('dien_thoai', 20)->nullable();
            $table->string('email', 255)->nullable();
            $table->unsignedTinyInteger('max_users')->default(15);
            $table->enum('subscription_plan', ['basic', 'standard', 'premium'])->default('basic');
            $table->boolean('is_active')->default(true);
            $table->json('settings')->nullable();
            $table->timestamps();
        });

        // Roles
        Schema::create('roles', function (Blueprint $table) {
            $table->tinyIncrements('id');
            $table->string('name', 50)->unique();
            $table->string('display_name', 100);
            $table->string('description', 255)->nullable();
        });

        // Permissions
        Schema::create('permissions', function (Blueprint $table) {
            $table->smallIncrements('id');
            $table->string('name', 100)->unique();
            $table->string('group', 50);
        });

        // Role-Permission pivot
        Schema::create('role_permission', function (Blueprint $table) {
            $table->unsignedTinyInteger('role_id');
            $table->unsignedSmallInteger('permission_id');
            $table->primary(['role_id', 'permission_id']);
            $table->foreign('role_id')->references('id')->on('roles')->onDelete('cascade');
            $table->foreign('permission_id')->references('id')->on('permissions')->onDelete('cascade');
        });

        // Alter users table
        Schema::table('users', function (Blueprint $table) {
            $table->unsignedInteger('organization_id')->after('id');
            $table->unsignedTinyInteger('role_id')->default(3)->after('organization_id');
            $table->string('ho_ten', 255)->nullable()->after('name');
            $table->string('dien_thoai', 20)->nullable()->after('email');
            $table->boolean('is_active')->default(true)->after('remember_token');
            $table->timestamp('last_login_at')->nullable()->after('is_active');

            $table->index('organization_id', 'idx_user_organization');
            $table->foreign('organization_id')->references('id')->on('organizations');
            $table->foreign('role_id')->references('id')->on('roles');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['organization_id']);
            $table->dropForeign(['role_id']);
            $table->dropIndex('idx_user_organization');
            $table->dropColumn(['organization_id', 'role_id', 'ho_ten', 'dien_thoai', 'is_active', 'last_login_at']);
        });

        Schema::dropIfExists('role_permission');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('roles');
        Schema::dropIfExists('organizations');
    }
};
