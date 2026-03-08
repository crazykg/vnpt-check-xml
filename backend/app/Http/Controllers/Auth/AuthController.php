<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Thông tin đăng nhập không chính xác.'],
            ]);
        }

        if (!$user->is_active) {
            throw ValidationException::withMessages([
                'email' => ['Tài khoản đã bị khóa.'],
            ]);
        }

        if (!$user->organization?->is_active) {
            throw ValidationException::withMessages([
                'email' => ['Đơn vị đã bị vô hiệu hóa.'],
            ]);
        }

        $user->update(['last_login_at' => now()]);

        $token = $user->createToken('spa-token')->plainTextToken;

        return response()->json([
            'user' => $this->userResponse($user),
            'token' => $token,
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Đã đăng xuất.']);
    }

    public function me(Request $request)
    {
        return response()->json([
            'user' => $this->userResponse($request->user()),
        ]);
    }

    private function userResponse(User $user): array
    {
        $user->load('organization', 'role');

        return [
            'id' => $user->id,
            'name' => $user->name,
            'ho_ten' => $user->ho_ten,
            'email' => $user->email,
            'dien_thoai' => $user->dien_thoai,
            'role' => $user->role?->name,
            'role_display' => $user->role?->display_name,
            'organization' => $user->organization ? [
                'id' => $user->organization->id,
                'ma_cskcb' => $user->organization->ma_cskcb,
                'ten' => $user->organization->ten,
            ] : null,
        ];
    }
}
