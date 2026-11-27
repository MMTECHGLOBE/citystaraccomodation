import React from 'react';
import Link from 'next/link';

export function PublicFooter() {
  return (
    <footer className="bg-brand-obsidian border-t border-white/10 text-gray-400 text-xs">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div className="space-y-2">
          <div className="font-serif text-base font-bold text-white">City Star Hotel &amp; Suites</div>
          <p className="leading-relaxed">
            Multi-branch luxury hospitality group serving Yobe, Gombe, and Abuja Corporate HQ with
            world-class comfort, uninterrupted power, and real-time online reservations.
          </p>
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
          <div className="font-bold text-white uppercase tracking-wider text-[11px]">Corporate HQ</div>
          <p>Abuja, Federal Capital Territory, Nigeria</p>
          <p>24/7 Reservations: +234 906 868 6675</p>
          <p className="pt-2 text-[11px] text-gray-500">
            &copy; {new Date().getFullYear()} City Star Hospitality Group. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
