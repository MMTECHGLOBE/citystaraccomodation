'use client';

import React from 'react';
import Link from 'next/link';
import { useSiteSettings } from '@/context/SiteSettingsContext';

export function PublicFooter() {
  const { settings } = useSiteSettings();

  return (
    <footer className="bg-brand-navy border-t-2 border-brand-gold/50 text-surface-canvas/80 text-xs">
      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            {settings.logoUrl ? (
              <div className="w-9 h-9 rounded-lg bg-surface-card p-1 flex items-center justify-center">
                <img
                  src={settings.logoUrl}
                  alt={settings.websiteName}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-lg bg-surface-card text-brand-navy font-serif font-bold text-sm flex items-center justify-center">
                {settings.monogram || 'TV'}
              </div>
            )}
            <div className="font-serif text-base font-bold text-ink-inverse">
              {settings.websiteName}
            </div>
          </div>
          <p className="leading-relaxed text-surface-canvas/75">{settings.footerAbout}</p>
        </div>

        <div className="space-y-2.5">
          <div className="font-bold text-ink-inverse uppercase tracking-wider text-[11px] border-b border-brand-gold/40 pb-1.5 inline-block">
            Explore
          </div>
          <ul className="space-y-1.5">
            <li>
              <Link href="/branches/damaturu" className="hover:text-ink-inverse transition">
                Damaturu Branch
              </Link>
            </li>
            <li>
              <Link href="/branches/gombe" className="hover:text-ink-inverse transition">
                Gombe Branch
              </Link>
            </li>
            <li>
              <Link href="/manage-booking" className="hover:text-ink-inverse transition">
                Manage Bookings
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-ink-inverse transition">
                Staff &amp; Guest Sign In
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <div className="font-bold text-ink-inverse uppercase tracking-wider text-[11px] border-b border-brand-gold/40 pb-1.5 inline-block">
            Corporate HQ &amp; Contact
          </div>
          <p>{settings.hqLocation}</p>
          <p>Phone: {settings.contactPhone}</p>
          {settings.whatsappNumber && <p>WhatsApp: {settings.whatsappNumber}</p>}
          <p>Email: {settings.contactEmail}</p>
          <p className="pt-3 text-[11px] text-surface-canvas/60">
            &copy; {new Date().getFullYear()} {settings.copyrightText}
          </p>
        </div>
      </div>
    </footer>
  );
}
