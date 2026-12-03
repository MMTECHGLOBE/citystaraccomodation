'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ROLE_LABELS, StaffRole } from '@citystar/shared';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { fetchMe } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';

export default function AcceptInvitePage() {
  const router = useRouter();
  const { user, staffProfile, loading: authLoading, refreshMe } = useAuth();
  const { settings } = useSiteSettings();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activated, setActivated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    let active = true;

    const initSession = async () => {
      const hash = typeof window !== 'undefined' ? window.location.hash : '';
      if (hash && hash.includes('access_token=')) {
        const params = new URLSearchParams(hash.replace(/^#/, ''));
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        if (accessToken && refreshToken) {
          await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
        }
      }

      const { data } = await supabase.auth.getSession();
      if (active) {
        if (data.session?.access_token) {
          await refreshMe(data.session.access_token);
        }
        setSessionReady(true);
      }
    };

    initSession();
    return () => {
      active = false;
    };
  }, [refreshMe]);

  const metadataName =
    staffProfile?.fullName ||
    user?.email?.split('@')[0] ||
    'Team Member';
  const assignedRole: StaffRole | undefined = staffProfile?.role;

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 6) {
      setErrorMsg('Please choose a password with at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter carefully.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        throw new Error(error.message);
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const me = await fetchMe(token);
      await refreshMe(token);

      setActivated(true);
      setTimeout(() => {
        router.replace(me.defaultDashboard);
      }, 1400);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save password. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || !sessionReady) {
    return (
      <div className="min-h-screen bg-surface-canvas flex flex-col items-center justify-center px-4 text-ink-primary">
        <Loader2 className="w-8 h-8 animate-spin text-brand-action" />
        <p className="mt-3 text-xs text-ink-muted">Preparing your staff onboarding...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-canvas flex flex-col items-center justify-center px-4 py-12 text-ink-primary">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white border border-surface-border font-serif font-bold text-2xl text-[#091E32] shadow-md overflow-hidden">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.websiteName}
                className="w-full h-full object-contain bg-white p-1.5"
              />
            ) : (
              <span>{settings.monogram || 'TV'}</span>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-action-subtle border border-brand-action/30 text-[11px] font-semibold text-brand-action">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Welcome to {settings.websiteName}</span>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
            Welcome to the Team, {metadataName.split(' ')[0]}!
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted max-w-sm mx-auto leading-relaxed">
            We&apos;re delighted to have you on board. Set your personal password below to
            activate your staff account and enter your workspace.
          </p>
        </div>

        <div className="bg-surface-card border border-surface-border rounded-2xl p-6 sm:p-8 shadow-xl space-y-5">
          {!user ? (
            <div className="space-y-4 text-center">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5 text-left">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>
                  This invitation link has expired or has already been used. Ask your
                  Super Admin to send a fresh invite, or sign in if you already created
                  your password.
                </span>
              </div>
              <Link
                href="/login"
                className="w-full py-3 rounded-xl bg-brand-action text-ink-inverse font-bold text-sm hover:bg-brand-action-hover transition flex items-center justify-center gap-2 shadow-sm"
              >
                <span>Go to Staff Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : activated ? (
            <div className="py-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="font-serif text-lg font-bold text-ink-primary">
                Account Activated!
              </h2>
              <p className="text-xs text-ink-muted">
                Taking you to your {assignedRole ? ROLE_LABELS[assignedRole] : 'Staff'} workspace...
              </p>
            </div>
          ) : (
            <>
              {/* Assigned Role & Branch Summary */}
              <div className="p-3.5 rounded-xl bg-surface-canvas border border-surface-border space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Authorized Email</span>
                  <span className="font-semibold text-ink-primary">{user.email}</span>
                </div>
                {assignedRole && (
                  <div className="flex items-center justify-between">
                    <span className="text-ink-muted flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-brand-action" /> Assigned Role
                    </span>
                    <span className="font-bold text-brand-action">
                      {ROLE_LABELS[assignedRole]}
                    </span>
                  </div>
                )}
                {staffProfile?.branch?.name && (
                  <div className="flex items-center justify-between">
                    <span className="text-ink-muted flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-brand-action" /> Branch
                    </span>
                    <span className="font-semibold text-ink-primary">
                      {staffProfile.branch.name}
                    </span>
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSetPassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Create Your Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full pl-10 pr-10 py-3 rounded-xl border border-surface-border bg-surface-card text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand-action focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-surface-border bg-surface-card text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand-action focus:border-transparent"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-brand-action text-ink-inverse font-bold text-sm hover:bg-brand-action-hover disabled:opacity-50 transition flex items-center justify-center gap-2 shadow-sm"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>Activate Account &amp; Enter Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
