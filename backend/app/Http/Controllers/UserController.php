<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Carbon\Carbon;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $query = User::with('role', 'organization');

        if (!$user->isSuperAdmin()) {
            $query->where('dm_cskcb_id', $user->dm_cskcb_id);
        } elseif ($orgId = $request->input('dm_cskcb_id')) {
            $query->where('dm_cskcb_id', $orgId);
        }

        return $query->orderByDesc('id')->paginate($request->input('per_page', 20));
    }

    public function store(Request $request)
    {
        $authUser = $request->user();

        $request->validate([
            'name' => 'required|string|max:255',
            'ho_ten' => 'nullable|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:6',
            'dien_thoai' => 'nullable|string|max:20',
            'role_id' => 'required|exists:roles,id',
            'dm_cskcb_id' => $authUser->isSuperAdmin() ? 'required|exists:dm_cskcb,id' : 'prohibited',
            'subscription_start' => 'nullable|date',
            'subscription_months' => 'nullable|in:3,6,9,12',
        ]);

        $orgId = $authUser->isSuperAdmin()
            ? $request->dm_cskcb_id
            : $authUser->dm_cskcb_id;

        // Check max users limit
        $org = \App\Models\Organization::find($orgId);
        $currentCount = User::where('dm_cskcb_id', $orgId)->count();
        if ($currentCount >= $org->max_users) {
            return response()->json(['error' => "Đã đạt giới hạn {$org->max_users} tài khoản cho đơn vị này."], 422);
        }

        // org_admin cannot create super_admin
        if (!$authUser->isSuperAdmin()) {
            $role = \App\Models\Role::find($request->role_id);
            if ($role->name === 'super_admin') {
                return response()->json(['error' => 'Không có quyền tạo tài khoản super admin.'], 403);
            }
        }

        $subStart = $request->subscription_start;
        $subMonths = $request->subscription_months;
        $expiresAt = ($subStart && $subMonths)
            ? Carbon::parse($subStart)->addMonths((int) $subMonths)->toDateString()
            : null;

        $user = User::create([
            'dm_cskcb_id' => $orgId,
            'role_id' => $request->role_id,
            'name' => $request->name,
            'ho_ten' => $request->ho_ten,
            'email' => $request->email,
            'password' => $request->password,
            'dien_thoai' => $request->dien_thoai,
            'subscription_start' => $subStart,
            'subscription_months' => $subMonths,
            'subscription_expires_at' => $expiresAt,
        ]);

        $user->load('role', 'organization');

        return response()->json($user, 201);
    }

    public function update(Request $request, $id)
    {
        $authUser = $request->user();
        $user = User::findOrFail($id);

        // Only super_admin can edit users from other orgs
        if (!$authUser->isSuperAdmin() && $user->dm_cskcb_id !== $authUser->dm_cskcb_id) {
            return response()->json(['error' => 'Không có quyền.'], 403);
        }

        $request->validate([
            'name' => 'sometimes|string|max:255',
            'ho_ten' => 'nullable|string|max:255',
            'email' => ['sometimes', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => 'nullable|string|min:6',
            'dien_thoai' => 'nullable|string|max:20',
            'role_id' => 'sometimes|exists:roles,id',
            'is_active' => 'sometimes|boolean',
            'dm_cskcb_id' => 'sometimes|nullable|exists:dm_cskcb,id',
            'subscription_start' => 'nullable|date',
            'subscription_months' => 'nullable|in:3,6,9,12',
        ]);

        $data = $request->only(['name', 'ho_ten', 'email', 'dien_thoai', 'role_id', 'is_active']);
        // Only super_admin can assign/change dm_cskcb_id
        if ($request->has('dm_cskcb_id') && $authUser->isSuperAdmin()) {
            $data['dm_cskcb_id'] = $request->dm_cskcb_id;
        }
        if ($request->filled('password')) {
            $data['password'] = $request->password;
        }

        // Handle subscription dates
        if ($request->has('subscription_start') || $request->has('subscription_months')) {
            $subStart = $request->input('subscription_start', $user->subscription_start?->toDateString());
            $subMonths = $request->input('subscription_months', $user->subscription_months);
            $data['subscription_start'] = $subStart;
            $data['subscription_months'] = $subMonths;
            $data['subscription_expires_at'] = ($subStart && $subMonths)
                ? Carbon::parse($subStart)->addMonths((int) $subMonths)->toDateString()
                : null;
        }

        $user->update($data);
        $user->load('role', 'organization');

        return response()->json($user);
    }

    public function destroy(Request $request, $id)
    {
        $authUser = $request->user();
        $user = User::findOrFail($id);

        if ($user->id === $authUser->id) {
            return response()->json(['error' => 'Không thể xóa chính mình.'], 422);
        }

        if (!$authUser->isSuperAdmin() && $user->dm_cskcb_id !== $authUser->dm_cskcb_id) {
            return response()->json(['error' => 'Không có quyền.'], 403);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json(['message' => 'Đã xóa tài khoản.']);
    }

    public function roles(Request $request)
    {
        $query = \App\Models\Role::query();
        if (!$request->user()->isSuperAdmin()) {
            $query->where('name', '!=', 'super_admin');
        }
        return $query->get();
    }

    public function organizations()
    {
        return \App\Models\Organization::select('id', 'ma', 'ten')
            ->where('is_active', true)
            ->orderBy('ten')
            ->get();
    }
}
