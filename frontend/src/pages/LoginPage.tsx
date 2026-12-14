import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { School, Lock, User, AlertCircle, ArrowRight, KeyRound, CheckCircle2, Clock } from 'lucide-react';
import api from '../api/client';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [slowNotice, setSlowNotice] = useState<boolean>(false);

  // Pre-warm backend immediately on login page mount
  useEffect(() => {
    api.get('/auth/ping').catch(() => {});
  }, []);

  // Forgot password modal state
  const [showForgot, setShowForgot] = useState<boolean>(false);
  const [forgotIdentifier, setForgotIdentifier] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [forgotLoading, setForgotLoading] = useState<boolean>(false);
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);

  const performLogin = async (userVal: string, passVal: string) => {
    setLoading(true);
    setError(null);
    setSlowNotice(false);

    const timer = setTimeout(() => {
      setSlowNotice(true);
    }, 1200);

    try {
      await login(userVal.trim(), passVal);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      clearTimeout(timer);
      setLoading(false);
      setSlowNotice(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(username, password);
  };

  const handleDemoLogin = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    performLogin(u, p);
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotError(null);
    setForgotMessage(null);
    try {
      const res = await api.post('/auth/forgot-password', {
        identifier: forgotIdentifier.trim(),
        newPassword: newPassword.trim(),
      });
      setForgotMessage(res.data.message || 'Password reset successfully');
      setTimeout(() => {
        setShowForgot(false);
        setPassword(newPassword);
        setUsername(forgotIdentifier);
      }, 1500);
    } catch (err: any) {
      setForgotError(err.response?.data?.message || 'Password reset failed');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-900 via-slate-900 to-slate-950 flex flex-col justify-center px-4 sm:px-6 lg:px-8 py-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        
        {/* School Crest & Header */}
        <div className="text-center">
          <div className="inline-flex w-24 h-24 rounded-3xl bg-white p-1.5 items-center justify-center shadow-xl shadow-purple-950/40 mb-3 ring-4 ring-purple-400/30">
            <img src="/logo.png" alt="Bluebell Blossom Pre-primary School Logo" className="w-full h-full object-contain rounded-2xl" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Bluebell Blossom
          </h1>
          <p className="text-sm font-bold text-purple-200 tracking-wide uppercase">
            Pre-primary School
          </p>
          <p className="mt-1 text-xs text-purple-300 font-medium italic">
            "We Celebrate Childhood!" • Vidyabharti Education Trust, Pune
          </p>
        </div>

        {/* Card */}
        <div className="mt-8 bg-white/95 backdrop-blur-xl py-8 px-6 sm:px-10 shadow-2xl rounded-3xl border border-white/20">

          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start space-x-2.5 text-xs text-rose-800 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick Demo / Dummy Logins Section FIRST */}
          <div className="mb-6 pb-5 border-b border-slate-100">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 text-center mb-3">
              Fast 1-Click Demo Sign-In
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {/* Parent Demo Button */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('parent1@bbps.edu', 'admin123')}
                className="p-2.5 rounded-xl border border-purple-200 bg-purple-50/70 hover:bg-purple-100 text-left transition-all group col-span-1 sm:col-span-2 flex items-center justify-between cursor-pointer disabled:opacity-60"
              >
                <div>
                  <span className="block text-xs font-black text-purple-900">
                    👨‍👩‍👧 Pre-Primary Parent
                  </span>
                  <span className="block text-[10px] text-purple-700 font-medium">
                    Aarav's Dad • Nursery Butterflies (parent1@bbps.edu)
                  </span>
                </div>
                <span className="text-[10px] font-bold text-purple-600 px-2 py-0.5 rounded-md bg-white border border-purple-200 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                  1-Click Login ⚡
                </span>
              </button>

              {/* Staff Demo Button */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('staff1@bbps.edu', 'admin123')}
                className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left transition-all cursor-pointer group disabled:opacity-60"
              >
                <div className="flex items-center justify-between">
                  <span className="block text-[11px] font-bold text-slate-800">
                    👩‍🏫 Preschool Staff
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 group-hover:text-emerald-700">1-Click ⚡</span>
                </div>
                <span className="block text-[10px] text-slate-500">
                  staff1@bbps.edu
                </span>
              </button>

              {/* Supervisor Demo Button */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('supervisor1@bbps.edu', 'admin123')}
                className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left transition-all cursor-pointer group disabled:opacity-60"
              >
                <div className="flex items-center justify-between">
                  <span className="block text-[11px] font-bold text-slate-800">
                    🧭 Supervisor
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 group-hover:text-emerald-700">1-Click ⚡</span>
                </div>
                <span className="block text-[10px] text-slate-500">
                  supervisor1@bbps.edu
                </span>
              </button>

              {/* Principal Demo Button */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('principal@bbps.edu', 'admin123')}
                className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-left transition-all cursor-pointer group col-span-1 sm:col-span-2 flex items-center justify-between disabled:opacity-60"
              >
                <div>
                  <span className="block text-xs font-bold text-emerald-950">
                    🏫 Principal / Admin
                  </span>
                  <span className="block text-[10px] text-emerald-700 font-medium">
                    Dr. Ananya Sharma (principal@bbps.edu)
                  </span>
                </div>
                <span className="text-[10px] font-bold text-emerald-700 px-2 py-0.5 rounded-md bg-white border border-emerald-200 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  1-Click Login ⚡
                </span>
              </button>
            </div>
          </div>

          <div className="relative mb-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-[11px] font-bold uppercase tracking-wider">
              <span className="bg-white px-3 text-slate-400">Or Sign In With Credentials</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Employee ID / Email */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Employee ID or Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. EMP001 or principal@bbps.edu"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-slate-50/50"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgot(true)}
                  className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-slate-50/50"
                />
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-emerald-600 hover:from-purple-700 hover:to-emerald-700 text-white font-bold text-sm shadow-lg shadow-purple-700/25 active:scale-[0.99] transition-all flex items-center justify-center space-x-2 disabled:opacity-60 cursor-pointer"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {slowNotice && (
              <div className="mt-3 p-3 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center space-x-2.5 text-xs text-amber-900 animate-pulse">
                <Clock className="w-4 h-4 text-amber-600 shrink-0 animate-spin" />
                <span>Connecting to school server... (First connection after idle may take a moment to wake up)</span>
              </div>
            )}

          </form>

        </div>

        {/* Footer info */}
        <p className="text-center text-xs text-slate-400 mt-6">
          © 2026 Bluebell Blossom Pre-primary School. Staff Attendance & Leave Portal.
        </p>

      </div>

      {/* Forgot Password Modal */}
      {showForgot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center space-x-2 text-slate-800 font-bold text-base mb-1">
              <KeyRound className="w-5 h-5 text-emerald-600" />
              <span>Reset Password</span>
            </div>
            <p className="text-xs text-slate-500 mb-4">Enter your employee ID or registered email along with your new password.</p>

            {forgotMessage && (
              <div className="mb-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{forgotMessage}</span>
              </div>
            )}

            {forgotError && (
              <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {forgotError}
              </div>
            )}

            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Employee ID or Email</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. staff1@bbps.edu or EMP004"
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Min 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForgot(false)}
                  className="flex-1 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="flex-1 py-2 text-xs font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {forgotLoading ? 'Updating...' : 'Reset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
