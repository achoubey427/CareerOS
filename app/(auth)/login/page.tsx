'use client';

import { useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';
import { AuthCard } from '@/components/auth/AuthCard';
import { AuthInput } from '@/components/auth/AuthInput';
import { GoogleButton } from '@/components/auth/GoogleButton';

// ─── Validation ──────────────────────────────────────────────
function validateEmail(email: string): string | undefined {
  if (!email) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address';
}

function validatePassword(password: string): string | undefined {
  if (!password) return 'Password is required';
  if (password.length < 6) return 'Password must be at least 6 characters';
}

// ─── Icons ───────────────────────────────────────────────────
function MailIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  );
}

// ─── Main Component ───────────────────────────────────────────
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirectTo') ?? '/dashboard';
  const callbackError = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(
    callbackError ? 'Authentication failed. Please try again.' : null
  );
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const supabase = createClient();

  // ── Validate form ────────────────────────────────────────
  const validate = useCallback(() => {
    const newErrors: typeof errors = {};
    const emailErr = validateEmail(email);
    const passErr = resetMode ? undefined : validatePassword(password);
    if (emailErr) newErrors.email = emailErr;
    if (passErr) newErrors.password = passErr;
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [email, password, resetMode]);

  // ── Email / Password login ───────────────────────────────
  const handleEmailLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setSubmitError(
          error.message === 'Invalid login credentials'
            ? 'Incorrect email or password. Please try again.'
            : error.message
        );
      } else {
        router.push(redirectTo);
        router.refresh();
      }
    } catch {
      setSubmitError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [email, password, validate, supabase, router, redirectTo]);

  // ── Password reset ───────────────────────────────────────
  const handlePasswordReset = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const emailErr = validateEmail(email);
    if (emailErr) { setErrors({ email: emailErr }); return; }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      });
      if (error) setSubmitError(error.message);
      else setResetSent(true);
    } catch {
      setSubmitError('Failed to send reset email. Try again.');
    } finally {
      setLoading(false);
    }
  }, [email, supabase]);

  // ── Google OAuth ─────────────────────────────────────────
  const handleGoogleLogin = useCallback(async () => {
    setSubmitError(null);
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${redirectTo}`,
        },
      });
      if (error) {
        setSubmitError(error.message);
        setGoogleLoading(false);
      }
      // If no error, the page will redirect to Google — keep loading state
    } catch {
      setSubmitError('Google sign-in failed. Try again.');
      setGoogleLoading(false);
    }
  }, [supabase, redirectTo]);

  // ─── Render ──────────────────────────────────────────────
  return (
    <AuthCard
      badge="Secure Authentication"
      title={resetMode ? 'Reset Password' : 'Welcome Back'}
      subtitle={
        resetMode
          ? 'Enter your email and we\'ll send a reset link.'
          : 'Sign in to your Career OS account to continue.'
      }
    >
      {/* Password Reset — success state */}
      <AnimatePresence mode="wait">
        {resetSent ? (
          <motion.div
            key="reset-sent"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-6"
          >
            <div className="w-14 h-14 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-white font-semibold mb-2">Check your inbox</p>
            <p className="text-slate-400 text-sm mb-6">We sent a reset link to <span className="text-cyan-400">{email}</span></p>
            <button
              onClick={() => { setResetMode(false); setResetSent(false); }}
              className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors no-min"
            >
              ← Back to login
            </button>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {/* Google OAuth Button */}
            {!resetMode && (
              <>
                <GoogleButton onClick={handleGoogleLogin} loading={googleLoading} />
                <div className="flex items-center gap-3 my-6">
                  <div className="flex-1 h-px bg-white/10" />
                  <span className="text-xs text-slate-600 font-medium">or continue with email</span>
                  <div className="flex-1 h-px bg-white/10" />
                </div>
              </>
            )}

            {/* Global error */}
            <AnimatePresence>
              {submitError && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-4 rounded-xl border border-red-500/30 px-4 py-3 text-sm text-red-400 flex items-start gap-2"
                  style={{ background: 'rgba(239,68,68,0.08)' }}
                  role="alert"
                >
                  <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {submitError}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Form */}
            <form onSubmit={resetMode ? handlePasswordReset : handleEmailLogin} noValidate>
              <div className="space-y-4">
                <AuthInput
                  label="Email address"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setErrors(p => ({ ...p, email: undefined })); }}
                  error={errors.email}
                  icon={<MailIcon />}
                  autoComplete="email"
                  inputMode="email"
                  required
                />

                {!resetMode && (
                  <AuthInput
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setErrors(p => ({ ...p, password: undefined })); }}
                    error={errors.password}
                    icon={<LockIcon />}
                    autoComplete="current-password"
                    required
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowPassword(v => !v)}
                        className="text-slate-500 hover:text-slate-300 transition-colors no-min"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    }
                  />
                )}
              </div>

              {/* Forgot password link */}
              {!resetMode && (
                <div className="flex justify-end mt-2 mb-6">
                  <button
                    type="button"
                    onClick={() => { setResetMode(true); setSubmitError(null); setErrors({}); }}
                    className="text-xs text-slate-500 hover:text-cyan-400 transition-colors no-min"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {resetMode && <div className="mb-6" />}

              {/* Submit button */}
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: loading ? 1 : 1.02, y: loading ? 0 : -1 }}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                className="w-full py-3.5 rounded-xl font-semibold text-sm text-white transition-all duration-300 relative overflow-hidden disabled:opacity-60 disabled:cursor-not-allowed"
                style={{
                  background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                  boxShadow: loading ? 'none' : '0 0 20px rgba(6,182,212,0.25)',
                }}
              >
                {/* Shimmer effect */}
                {!loading && (
                  <div className="absolute inset-0 bg-white/10 translate-x-[-100%] hover:translate-x-0 transition-transform duration-300" />
                )}
                <span className="relative flex items-center justify-center gap-2">
                  {loading && (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  )}
                  {loading
                    ? (resetMode ? 'Sending...' : 'Signing in...')
                    : (resetMode ? 'Send Reset Link' : 'Sign In')
                  }
                </span>
              </motion.button>

              {resetMode && (
                <button
                  type="button"
                  onClick={() => { setResetMode(false); setSubmitError(null); setErrors({}); }}
                  className="w-full mt-3 text-sm text-slate-500 hover:text-slate-300 transition-colors py-2 no-min"
                >
                  ← Back to login
                </button>
              )}
            </form>

            {/* Sign up link */}
            {!resetMode && (
              <p className="mt-6 text-center text-sm text-slate-500">
                Don&apos;t have an account?{' '}
                <Link
                  href="/signup"
                  className="text-cyan-400 hover:text-cyan-300 font-medium transition-colors no-min"
                >
                  Create one free →
                </Link>
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthCard
          badge="Secure Authentication"
          title="Loading..."
          subtitle="Please wait while we set up secure access."
        >
          <div className="flex items-center justify-center py-12">
            <svg className="w-8 h-8 animate-spin text-cyan-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        </AuthCard>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
