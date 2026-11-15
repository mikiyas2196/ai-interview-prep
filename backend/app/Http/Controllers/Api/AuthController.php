<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Profile;
use App\Models\UserSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        try {
            $data = DB::transaction(function () use ($validated) {
                $user = User::create([
                    'name' => $validated['name'],
                    'email' => $validated['email'],
                    'password' => Hash::make($validated['password']),
                ]);

                // Auto-create Profile and UserSetting
                Profile::create([
                    'user_id' => $user->id,
                    'full_name' => $user->name,
                ]);

                UserSetting::create([
                    'user_id' => $user->id,
                ]);

                $token = $user->createToken('auth_token')->plainTextToken;

                return [
                    'user' => $user->load(['profile', 'settings']),
                    'token' => $token,
                ];
            });

            return response()->json([
                'message' => 'User registered successfully',
                'user' => $data['user'],
                'token' => $data['token'],
            ], 201);
        } catch (\Throwable $e) {
            Log::error('User registration failed: ' . $e->getMessage(), [
                'exception' => $e,
                'email' => $validated['email'] ?? null,
            ]);

            return response()->json([
                'message' => 'Registration failed due to a server error. Please try again.',
                'error' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Invalid credentials provided.'],
            ]);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'user' => $user->load(['profile', 'settings']),
            'token' => $token,
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully'
        ]);
    }

    public function me(Request $request)
    {
        return response()->json([
            'user' => $request->user()->load([
                'profile',
                'educations',
                'experiences',
                'skills',
                'projects',
                'certifications',
                'settings'
            ])
        ]);
    }
}
