'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LogIn, Menu, Search, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';

export function PublicNavbar() {
  const { user, staffProfile, defaultDashboard } = useAuth();
  const { settings } = useSiteSettings();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-brand-navy text-ink-inverse shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3 min-w-0">
          {settings.logoUrl ? (
            <div className="w-10 h-10 rounded-xl bg-surface-card p-1 border border-brand-gold/40 flex items-center justify-center flex-shrink-0 shadow-sm">
              <img
                src={settings.logoUrl}
                alt={settings.websiteName}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-surface-card border border-brand-gold/50 flex items-center justify-center font-serif font-bold text-brand-navy text-base flex-shrink-0 shadow-sm">
              {settings.monogram || 'TV'}
            </div>
          )}
          <div className="min-w-0">
            <div className="font-serif font-bold text-sm sm:text-base tracking-wide leading-none truncate uppercase text-ink-inverse">
              {settings.websiteName}
            </div>
            <div className="text-[9px] uppercase tracking-[0.22em] text-brand-gold-subtle/90 mt-1 truncate">
              {settings.tagline}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-surface-canvas/85">
          <Link href="/" className="hover:text-ink-inverse hover:underline underline-offset-4 decoration-brand-gold transition">
            Destinations
          </Link>
          <Link href="/branches/damaturu" className="hover:text-ink-inverse hover:underline underline-offset-4 decoration-brand-gold transition">
            Damaturu
          </Link>
          <Link href="/branches/gombe" className="hover:text-ink-inverse hover:underline underline-offset-4 decoration-brand-gold transition">
            Gombe
          </Link>
          <Link href="/manage-booking" className="hover:text-ink-inverse hover:underline underline-offset-4 decoration-brand-gold transition inline-flex items-center gap-1">
            <Search className="w-3.5 h-3.5 text-brand-gold-subtle" /> Manage Bookings
          </Link>
          {user && !staffProfile && (
            <Link href="/my-bookings" className="hover:text-ink-inverse hover:underline underline-offset-4 decoration-brand-gold transition">
              My Stays
            </Link>
          )}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <Link
              href={staffProfile ? defaultDashboard : '/my-bookings'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-card text-brand-navy text-xs font-bold hover:bg-brand-gold-subtle border border-brand-gold/40 transition shadow-sm"
            >
              <ShieldCheck className="w-4 h-4 text-brand-gold" />
              <span>{staffProfile ? 'Staff Portal' : 'My Account'}</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/25 text-xs font-semibold text-ink-inverse hover:border-brand-gold hover:bg-brand-navy-hover transition"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-card text-brand-navy text-xs font-bold hover:bg-brand-gold-subtle border border-brand-gold/40 transition shadow-sm"
              >
                <UserPlus className="w-3.5 h-3.5 text-brand-gold" /> Guest Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden p-2 rounded-xl border border-white/20 text-ink-inverse hover:bg-brand-navy-hover min-w-[42px] min-h-[42px] flex items-center justify-center"
          aria-label="Toggle Menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="md:hidden border-t border-white/10 bg-brand-navy-hover px-4 py-4 space-y-2 animate-dropdown-reveal">
          {[
            { label: 'All Branches', href: '/' },
            { label: 'Damaturu Branch', href: '/branches/damaturu' },
            { label: 'Gombe Branch', href: '/branches/gombe' },
            { label: 'Manage Bookings', href: '/manage-booking' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block px-3.5 py-3 rounded-xl text-sm font-medium text-surface-canvas hover:bg-brand-navy"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2">
            {user ? (
              <Link
                href={staffProfile ? defaultDashboard : '/my-bookings'}
                onClick={() => setOpen(false)}
                className="col-span-2 py-3 text-center rounded-xl bg-surface-card text-brand-navy border border-brand-gold/40 text-xs font-bold"
              >
                {staffProfile ? 'Open Staff Portal' : 'View My Bookings'}
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="py-3 text-center rounded-xl border border-white/25 text-xs font-semibold text-ink-inverse"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setOpen(false)}
                  className="py-3 text-center rounded-xl bg-surface-card text-brand-navy border border-brand-gold/40 text-xs font-bold"
                >
                  Guest Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
