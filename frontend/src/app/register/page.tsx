'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Brain, ArrowRight, Lock, Mail, User as UserIcon, AlertCircle } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== passwordConfirmation) {
      setError('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      await register(name, email, password, passwordConfirmation);
      router.push('/profile');
    } catch (err: any) {
      if (err.response?.data?.errors) {
        const errorMessages = Object.values(err.response.data.errors)
          .flat()
          .join(' ');
        setError(errorMessages);
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (typeof err.response?.data === 'string' && (err.response.data.includes('Internal Server Error') || err.response.status === 500)) {
        setError('Cannot connect to backend server (500). Please make sure the Node.js API is running on port 8000.');
      } else if (err.message) {
        if (err.message.includes('500') || err.message.includes('Network Error')) {
          setError('Backend service unavailable (500). Please ensure the Node.js backend server is running on port 8000.');
        } else {
          setError(err.message);
        }
      } else {
        setError('Registration failed. Please check form details.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBEFEB] text-[#202024] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8 bg-white border border-[#EEE9E7] p-8 rounded-3xl shadow-[0_4px_20px_rgba(22,22,24,0.04)]">
        <div className="text-center space-y-2">
          <div className="inline-flex bg-[#FFF0EA] border border-[#FFE8D5] p-3 rounded-2xl text-[#F45B3D] mb-2">
            <Brain className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-[#202024]">Create Candidate Account</h2>
          <p className="text-xs text-[#514D4D]">
            Start building your long-term AI interview memory profile
          </p>
        </div>

        {error && (
          <div className="bg-[#FFF0EA] border border-[#F45B3D]/30 p-3 rounded-xl text-[#D9432A] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#202024] mb-1.5">Full Name</label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-[#777477] absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white border border-[#EEE9E7] rounded-xl pl-10 pr-4 py-2.5 text-[#202024] placeholder-[#777477] focus:outline-none focus:border-[#F45B3D] transition-colors"
                placeholder="Alex Rivera"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202024] mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#777477] absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-[#EEE9E7] rounded-xl pl-10 pr-4 py-2.5 text-[#202024] placeholder-[#777477] focus:outline-none focus:border-[#F45B3D] transition-colors"
                placeholder="alex@example.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202024] mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#777477] absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white border border-[#EEE9E7] rounded-xl pl-10 pr-4 py-2.5 text-[#202024] placeholder-[#777477] focus:outline-none focus:border-[#F45B3D] transition-colors"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202024] mb-1.5">Confirm Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#777477] absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                className="w-full bg-white border border-[#EEE9E7] rounded-xl pl-10 pr-4 py-2.5 text-[#202024] placeholder-[#777477] focus:outline-none focus:border-[#F45B3D] transition-colors"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#F45B3D] hover:bg-[#D9432A] text-white font-semibold py-3 rounded-full transition-colors flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            {submitting ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Create Profile & Continue</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center text-xs text-[#514D4D] pt-3 border-t border-[#EEE9E7]">
          Already have an account?{' '}
          <Link href="/login" className="text-[#F45B3D] hover:text-[#D9432A] font-semibold">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
