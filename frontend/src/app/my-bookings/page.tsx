'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, LogOut } from 'lucide-react';
import { BookingRecord, fetchMyBookings } from '@/lib/api';
import { formatNaira } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';

export default function MyBookingsPage() {
  const { user, loading: authLoading, signOut } = useAuth();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    fetchMyBookings()
      .then(setBookings)
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, [authLoading, user]);

  return (
    <div className="min-h-screen flex flex-col bg-brand-obsidian text-white">
      <PublicNavbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-10 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold">My Reservations</h1>
            <p className="text-xs text-gray-400">Your stay history across all Travel View Hotel branches.</p>
          </div>
          {user && (
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 text-xs font-semibold hover:border-red-400"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          )}
        </div>

        {loading || authLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-brand-gold text-sm">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading bookings...
          </div>
        ) : !user ? (
          <div className="rounded-2xl bg-brand-card border border-white/10 p-8 text-center space-y-3">
            <p className="text-sm text-gray-300">Sign in to view your saved booking history, or use Manage Booking with your reference.</p>
            <div className="flex justify-center gap-3">
              <Link href="/login" className="px-5 py-2.5 rounded-xl bg-brand-gold text-brand-obsidian text-xs font-bold">
                Sign In
              </Link>
              <Link href="/manage-booking" className="px-5 py-2.5 rounded-xl border border-white/15 text-xs font-semibold">
                Lookup by Ref
              </Link>
            </div>
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl bg-brand-card border border-white/10 p-8 text-center text-sm text-gray-400">
            No reservations found yet. <Link href="/" className="text-brand-gold underline">Explore branches</Link>.
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl bg-brand-card border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-brand-gold">{b.bookingRef}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold">
                      {b.bookingStatus}
                    </span>
                  </div>
                  <div className="text-sm font-bold">
                    {b.branch?.name} — {b.category?.name}
                  </div>
                  <div className="text-xs text-gray-400">
                    {b.checkInDate.slice(0, 10)} to {b.checkOutDate.slice(0, 10)} ({b.nights} nights)
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <div className="text-base font-bold text-brand-gold">{formatNaira(b.totalAmount)}</div>
                  <div className="text-[11px] text-gray-400">{b.paymentStatus}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
