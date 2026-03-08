<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\DmKhoaController;
use App\Http\Controllers\DmDvktController;
use App\Http\Controllers\DmNhanVienController;
use App\Http\Controllers\XmlImportController;
use App\Http\Controllers\DmBenhIcdController;
use App\Http\Controllers\DmDonViController;
use App\Http\Controllers\DmThietBiController;
use App\Http\Controllers\CheckRuleController;
use App\Http\Controllers\CheckErrorController;

// Public routes
Route::post('/login', [AuthController::class, 'login']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // User management
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::put('/users/{id}', [UserController::class, 'update']);
    Route::delete('/users/{id}', [UserController::class, 'destroy']);
    Route::get('/roles', [UserController::class, 'roles']);
    Route::get('/organizations', [UserController::class, 'organizations']);

    // Danh mục Khoa KCB
    Route::get('/dm-khoa', [DmKhoaController::class, 'index']);
    Route::get('/dm-khoa/export', [DmKhoaController::class, 'export']);
    Route::get('/dm-khoa/template', [DmKhoaController::class, 'template']);
    Route::post('/dm-khoa', [DmKhoaController::class, 'store']);
    Route::put('/dm-khoa/{id}', [DmKhoaController::class, 'update']);
    Route::delete('/dm-khoa/{id}', [DmKhoaController::class, 'destroy']);
    Route::post('/dm-khoa/import', [DmKhoaController::class, 'import']);

    // Danh mục DVKT (Giường + TT/PT gộp)
    Route::get('/dm-dvkt', [DmDvktController::class, 'index']);
    Route::get('/dm-dvkt/export', [DmDvktController::class, 'export']);
    Route::get('/dm-dvkt/template', [DmDvktController::class, 'template']);
    Route::post('/dm-dvkt', [DmDvktController::class, 'store']);
    Route::put('/dm-dvkt/{id}', [DmDvktController::class, 'update']);
    Route::delete('/dm-dvkt/{id}', [DmDvktController::class, 'destroy']);
    Route::post('/dm-dvkt/import', [DmDvktController::class, 'import']);

    // Danh mục Nhân viên Y tế
    Route::get('/dm-nhanvien', [DmNhanVienController::class, 'index']);
    Route::get('/dm-nhanvien/export', [DmNhanVienController::class, 'export']);
    Route::get('/dm-nhanvien/template', [DmNhanVienController::class, 'template']);
    Route::post('/dm-nhanvien', [DmNhanVienController::class, 'store']);
    Route::put('/dm-nhanvien/{id}', [DmNhanVienController::class, 'update']);
    Route::delete('/dm-nhanvien/{id}', [DmNhanVienController::class, 'destroy']);
    Route::post('/dm-nhanvien/import', [DmNhanVienController::class, 'import']);

    // Danh mục Bệnh ICD
    Route::get('/dm-benh-icd', [DmBenhIcdController::class, 'index']);
    Route::get('/dm-benh-icd/export', [DmBenhIcdController::class, 'export']);
    Route::get('/dm-benh-icd/template', [DmBenhIcdController::class, 'template']);
    Route::post('/dm-benh-icd', [DmBenhIcdController::class, 'store']);
    Route::put('/dm-benh-icd/{ma}', [DmBenhIcdController::class, 'update']);
    Route::delete('/dm-benh-icd/{ma}', [DmBenhIcdController::class, 'destroy']);
    Route::post('/dm-benh-icd/import', [DmBenhIcdController::class, 'import']);

    // Danh mục Đơn vị
    Route::get('/dm-donvi', [DmDonViController::class, 'index']);
    Route::get('/dm-donvi/export', [DmDonViController::class, 'export']);
    Route::get('/dm-donvi/template', [DmDonViController::class, 'template']);
    Route::post('/dm-donvi', [DmDonViController::class, 'store']);
    Route::put('/dm-donvi/{id}', [DmDonViController::class, 'update']);
    Route::delete('/dm-donvi/{id}', [DmDonViController::class, 'destroy']);
    Route::post('/dm-donvi/import', [DmDonViController::class, 'import']);

    // Danh mục Thiết bị
    Route::get('/dm-thiet-bi', [DmThietBiController::class, 'index']);
    Route::get('/dm-thiet-bi/export', [DmThietBiController::class, 'export']);
    Route::get('/dm-thiet-bi/template', [DmThietBiController::class, 'template']);
    Route::post('/dm-thiet-bi', [DmThietBiController::class, 'store']);
    Route::put('/dm-thiet-bi/{id}', [DmThietBiController::class, 'update']);
    Route::delete('/dm-thiet-bi/{id}', [DmThietBiController::class, 'destroy']);
    Route::post('/dm-thiet-bi/import', [DmThietBiController::class, 'import']);

    // XML Import
    Route::post('/xml-import/upload-chunk', [XmlImportController::class, 'uploadChunk']);
    Route::post('/xml-import/upload', [XmlImportController::class, 'upload']);
    Route::post('/xml-import/{id}/process', [XmlImportController::class, 'process']);
    Route::get('/xml-import/{id}/status', [XmlImportController::class, 'status']);
    Route::get('/xml-import/history', [XmlImportController::class, 'history']);

    // Hồ sơ (xml1_tong_hop)
    Route::get('/ho-so/filters', [XmlImportController::class, 'hoSoFilters']);
    Route::get('/ho-so', [XmlImportController::class, 'hoSoList']);

    // XML data listing (xml2-xml11)
    Route::get('/xml-data/{type}', [XmlImportController::class, 'xmlList']);

    // Check Rules
    Route::get('/check-rules/stats', [CheckRuleController::class, 'stats']);
    Route::get('/check-rules', [CheckRuleController::class, 'index']);
    Route::post('/check-rules', [CheckRuleController::class, 'store']);
    Route::put('/check-rules/{stt}', [CheckRuleController::class, 'update']);
    Route::delete('/check-rules/{stt}', [CheckRuleController::class, 'destroy']);
    Route::post('/check-rules/import', [CheckRuleController::class, 'import']);

    // Check Errors
    Route::get('/check-errors/stats', [CheckErrorController::class, 'stats']);
    Route::get('/check-errors', [CheckErrorController::class, 'index']);
    Route::delete('/check-errors/{id}', [CheckErrorController::class, 'destroy']);
});
