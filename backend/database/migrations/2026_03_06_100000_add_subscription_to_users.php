<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->date('subscription_start')->nullable()->after('last_login_at');
            $table->unsignedTinyInteger('subscription_months')->nullable()->after('subscription_start');
            $table->date('subscription_expires_at')->nullable()->after('subscription_months');
            $table->index('subscription_expires_at');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['subscription_expires_at']);
            $table->dropColumn(['subscription_start', 'subscription_months', 'subscription_expires_at']);
        });
    }
};
