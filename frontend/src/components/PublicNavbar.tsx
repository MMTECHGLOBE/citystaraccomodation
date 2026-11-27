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
    <header className="sticky top-0 z-40 border-b border-white/10 bg-brand-obsidian/95 backdrop-blur text-white">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          {settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt={settings.websiteName}
              className="w-9 h-9 rounded-xl object-contain bg-white p-0.5 border border-brand-gold/50 flex-shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-brand-forest border border-brand-gold/50 flex items-center justify-center font-serif font-bold text-brand-gold text-base flex-shrink-0">
              {settings.monogram || 'TV'}
            </div>
          )}
          <div className="min-w-0">
            <div className="font-serif font-bold text-sm sm:text-base tracking-wide leading-none truncate uppercase">
              {settings.websiteName}
            </div>
            <div className="text-[9px] uppercase tracking-[0.22em] text-brand-gold mt-0.5 truncate">
              {settings.tagline}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-gray-300">
          <Link href="/" className="hover:text-brand-gold transition">
            Destinations
          </Link>
          <Link href="/branches/damaturu" className="hover:text-brand-gold transition">
            Damaturu
          </Link>
          <Link href="/branches/gombe" className="hover:text-brand-gold transition">
            Gombe
          </Link>
          <Link href="/manage-booking" className="hover:text-brand-gold transition inline-flex items-center gap-1">
            <Search className="w-3.5 h-3.5" /> Manage Booking
          </Link>
          {user && !staffProfile && (
            <Link href="/my-bookings" className="hover:text-brand-gold transition">
              My Stays
            </Link>
          )}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <Link
              href={staffProfile ? defaultDashboard : '/my-bookings'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-gold text-brand-obsidian text-xs font-bold hover:opacity-95 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{staffProfile ? 'Staff Portal' : 'My Account'}</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 text-xs font-semibold hover:border-brand-gold transition"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-gold text-brand-obsidian text-xs font-bold hover:opacity-95 transition"
              >
                <UserPlus className="w-3.5 h-3.5" /> Guest Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden p-2 rounded-xl border border-white/15 text-gray-200 min-w-[42px] min-h-[42px] flex items-center justify-center"
          aria-label="Toggle Menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="md:hidden border-t border-white/10 bg-brand-card px-4 py-4 space-y-2">
          {[
            { label: 'All Branches', href: '/' },
            { label: 'Damaturu Branch', href: '/branches/damaturu' },
            { label: 'Gombe Branch', href: '/branches/gombe' },
            { label: 'Manage / Cancel Booking', href: '/manage-booking' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block px-3.5 py-3 rounded-xl text-sm font-medium text-gray-200 hover:bg-white/5"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2">
            {user ? (
              <Link
                href={staffProfile ? defaultDashboard : '/my-bookings'}
                onClick={() => setOpen(false)}
                className="col-span-2 py-3 text-center rounded-xl bg-brand-gold text-brand-obsidian text-xs font-bold"
              >
                {staffProfile ? 'Open Staff Portal' : 'View My Bookings'}
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="py-3 text-center rounded-xl border border-white/15 text-xs font-semibold"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setOpen(false)}
                  className="py-3 text-center rounded-xl bg-brand-gold text-brand-obsidian text-xs font-bold"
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
