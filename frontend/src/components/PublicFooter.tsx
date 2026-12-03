'use client';

import React from 'react';
import Link from 'next/link';
import { useSiteSettings } from '@/context/SiteSettingsContext';

export function PublicFooter() {
  const { settings } = useSiteSettings();

  return (
    <footer className="bg-brand-navy border-t-2 border-brand-action/40 text-ink-inverse/80 text-xs">
      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {settings.logoUrl ? (
              <div className="w-14 h-14 rounded-xl bg-white p-0.5 flex items-center justify-center shadow-sm overflow-hidden flex-shrink-0">
                <img
                  src={settings.logoUrl}
                  alt={settings.websiteName}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-14 h-14 rounded-xl bg-white text-[#091E32] font-serif font-bold text-lg flex items-center justify-center shadow-sm flex-shrink-0">
                {settings.monogram || 'TV'}
              </div>
            )}
            <div className="font-serif text-base font-bold text-ink-inverse">
              {settings.websiteName}
            </div>
          </div>
          <p className="leading-relaxed text-ink-inverse/75">{settings.footerAbout}</p>
        </div>

        <div className="space-y-2.5">
          <div className="font-bold text-ink-inverse uppercase tracking-wider text-[11px] border-b border-brand-action/50 pb-1.5 inline-block">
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
          <div className="font-bold text-ink-inverse uppercase tracking-wider text-[11px] border-b border-brand-action/50 pb-1.5 inline-block">
            Corporate HQ &amp; Contact
          </div>
          <p>{settings.hqLocation}</p>
          <p>Phone: {settings.contactPhone}</p>
          {settings.whatsappNumber && <p>WhatsApp: {settings.whatsappNumber}</p>}
          <p>Email: {settings.contactEmail}</p>
          <p className="pt-3 text-[11px] text-ink-inverse/60">
            &copy; {new Date().getFullYear()} {settings.copyrightText}
          </p>
        </div>
      </div>
    </footer>
  );
}
