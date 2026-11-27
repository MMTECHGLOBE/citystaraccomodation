'use client';

import React from 'react';
import Link from 'next/link';
import { useSiteSettings } from '@/context/SiteSettingsContext';

export function PublicFooter() {
  const { settings } = useSiteSettings();

  return (
    <footer className="bg-brand-obsidian border-t border-white/10 text-gray-400 text-xs">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5">
            {settings.logoUrl && (
              <img
                src={settings.logoUrl}
                alt={settings.websiteName}
                className="w-8 h-8 rounded-lg object-contain bg-white p-0.5"
              />
            )}
            <div className="font-serif text-base font-bold text-white">{settings.websiteName}</div>
          </div>
          <p className="leading-relaxed">{settings.footerAbout}</p>
        </div>

        <div className="space-y-2">
          <div className="font-bold text-white uppercase tracking-wider text-[11px]">Explore</div>
          <ul className="space-y-1.5">
            <li><Link href="/branches/damaturu" className="hover:text-brand-gold">Damaturu Branch</Link></li>
            <li><Link href="/branches/gombe" className="hover:text-brand-gold">Gombe Branch</Link></li>
            <li><Link href="/manage-booking" className="hover:text-brand-gold">Manage / Cancel Reservation</Link></li>
            <li><Link href="/login" className="hover:text-brand-gold">Staff &amp; Guest Sign In</Link></li>
          </ul>
        </div>

        <div className="space-y-2">
          <div className="font-bold text-white uppercase tracking-wider text-[11px]">
            Corporate HQ &amp; Contact
          </div>
          <p>{settings.hqLocation}</p>
          <p>Phone: {settings.contactPhone}</p>
          {settings.whatsappNumber && <p>WhatsApp: {settings.whatsappNumber}</p>}
          <p>Email: {settings.contactEmail}</p>
          <p className="pt-2 text-[11px] text-gray-500">
            &copy; {new Date().getFullYear()} {settings.copyrightText}
          </p>
        </div>
      </div>
    </footer>
  );
}
