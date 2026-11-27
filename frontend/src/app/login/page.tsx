'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { ApiClientError, fetchMe } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';

export default function UnifiedLoginPage() {
  const router = useRouter();
  const { user, defaultDashboard, loading: authLoading, authError, refreshMe } = useAuth();
  const { settings } = useSiteSettings();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(defaultDashboard);
    }
  }, [authLoading, user, defaultDashboard, router]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data.session) {
        throw new Error(error?.message || 'Invalid email or password.');
      }

      // Strictly verify JWT and resolve RBAC profile from Render backend (/api/me)
      const me = await fetchMe(data.session.access_token);
      await refreshMe(data.session.access_token);
      router.replace(me.defaultDashboard);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'STAFF_DEACTIVATED') {
        await supabase.auth.signOut();
        setErrorMsg(err.message);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-obsidian flex flex-col items-center justify-center px-4 py-12 text-white">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-forest border border-brand-gold/50 font-serif font-bold text-2xl text-brand-gold shadow-lg overflow-hidden">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt={settings.websiteName} className="w-full h-full object-contain bg-white p-1" />
            ) : (
              settings.monogram || 'TV'
            )}
          </Link>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-wide">
            {settings.websiteName} Sign In
          </h1>
          <p className="text-xs text-gray-400">
            Guests, Branch Operations, and Corporate HQ — automatically routed to your workspace.
          </p>
        </div>

        <div className="bg-brand-card border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5">
          {(errorMsg || authError) && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span>{errorMsg || authError}</span>
            </div>
          )}

          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] uppercase tracking-wider text-brand-gold font-semibold">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@travelviewhotel.com"
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-gold"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] uppercase tracking-wider text-brand-gold font-semibold">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-gold"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-brand-gold text-brand-obsidian font-bold text-xs uppercase tracking-wider hover:opacity-95 disabled:opacity-50 transition flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 flex flex-col gap-2 text-center text-xs text-gray-400">
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-gold" />
              Staff accounts are invite-only via Corporate HQ or Branch Managers.
            </p>
            <p>
              New guest?{' '}
              <Link href="/signup" className="text-brand-gold font-semibold hover:underline">
                Create a guest account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
