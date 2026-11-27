'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Printer, Search, XCircle } from 'lucide-react';
import { BookingRecord, cancelBooking, lookupBooking } from '@/lib/api';
import { formatNaira } from '@/lib/utils';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';

export default function ManageBookingPage() {
  const [ref, setRef] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    setBooking(null);

    try {
      const data = await lookupBooking(ref.trim().toUpperCase(), contact.trim());
      setBooking(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reservation not found.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!booking) return;
    setCancelling(true);
    setError(null);
    try {
      const res = await cancelBooking(booking.bookingRef, contact.trim());
      setNotice(res.message);
      setBooking({ ...booking, bookingStatus: 'CANCELLED' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel reservation.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-obsidian text-white">
      <PublicNavbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-10 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold">Manage or Cancel Booking</h1>
          <p className="text-xs sm:text-sm text-gray-400">
            Enter your official booking reference and the email or phone number used during checkout.
          </p>
        </div>

        <form
          onSubmit={handleLookup}
          className="rounded-2xl bg-brand-card border border-white/10 p-5 sm:p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="Booking Ref (e.g. DMT-2026-849201)"
              className="rounded-xl bg-white/5 border border-white/15 px-3.5 py-3 text-sm text-white uppercase placeholder-gray-500"
            />
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Guest Email or Phone"
              className="rounded-xl bg-white/5 border border-white/15 px-3.5 py-3 text-sm text-white placeholder-gray-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] rounded-xl bg-brand-gold text-brand-obsidian font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Retrieve Reservation</span>
          </button>
        </form>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {booking && (
          <div className="rounded-3xl bg-brand-card border border-white/15 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-gray-400">
                  Booking Reference
                </div>
                <div className="font-mono text-2xl font-black text-brand-gold">
                  {booking.bookingRef}
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-white/10 text-white">
                {booking.bookingStatus}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-gray-400 block">Branch</span>
                <span className="font-semibold">{booking.branch?.name}</span>
              </div>
              <div>
                <span className="text-gray-400 block">Room Category</span>
                <span className="font-semibold">
                  {booking.category?.name}
                  {booking.assignedRoom ? ` (Room ${booking.assignedRoom.roomNumber})` : ''}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block">Guest</span>
                <span className="font-semibold">{booking.guestName}</span>
              </div>
              <div>
                <span className="text-gray-400 block">Stay Dates</span>
                <span className="font-semibold">
                  {booking.checkInDate.slice(0, 10)} to {booking.checkOutDate.slice(0, 10)} ({booking.nights} nights)
                </span>
              </div>
              <div>
                <span className="text-gray-400 block">Payment</span>
                <span className="font-semibold">
                  {booking.paymentMethod} • {booking.paymentStatus}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block">Total Amount</span>
                <span className="font-bold text-brand-gold text-sm">
                  {formatNaira(booking.totalAmount)}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 text-xs font-semibold hover:border-brand-gold"
              >
                <Printer className="w-4 h-4" /> Print Receipt
              </button>

              {(booking.bookingStatus === 'CONFIRMED' || booking.bookingStatus === 'PENDING_PAYMENT') && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancel}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" />
                  {cancelling ? 'Cancelling...' : 'Cancel Reservation'}
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
