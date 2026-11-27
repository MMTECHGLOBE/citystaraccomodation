'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Loader2,
  Printer,
  Save,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  BookingRecord,
  cancelBooking,
  fetchAvailabilityCalendar,
  lookupBooking,
  modifyBooking,
} from '@/lib/api';
import { formatNaira } from '@/lib/utils';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { LuxuryDateRangePicker } from '@/components/LuxuryDateRangePicker';

function calcNights(start: string, end: string): number {
  const diff =
    new Date(`${end}T00:00:00Z`).getTime() - new Date(`${start}T00:00:00Z`).getTime();
  return Math.max(1, Math.round(diff / 86_400_000));
}

export default function ManageBookingPage() {
  const [ref, setRef] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [soldOutDates, setSoldOutDates] = useState<Set<string>>(new Set());
  const [editForm, setEditForm] = useState({
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    whatsappNumber: '',
    checkInDate: '',
    checkOutDate: '',
  });

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    setBooking(null);
    setIsEditing(false);

    try {
      const data = await lookupBooking(ref.trim().toUpperCase(), contact.trim());
      setBooking(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reservation not found.');
    } finally {
      setLoading(false);
    }
  };

  const openEditPanel = async () => {
    if (!booking) return;
    setError(null);
    setNotice(null);
    setEditForm({
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      guestPhone: booking.guestPhone,
      whatsappNumber: booking.whatsappNumber || '',
      checkInDate: booking.checkInDate.slice(0, 10),
      checkOutDate: booking.checkOutDate.slice(0, 10),
    });
    setIsEditing(true);

    try {
      const cal = await fetchAvailabilityCalendar(booking.branchId, booking.categoryId, 60);
      setSoldOutDates(new Set(cal.soldOutDates));
    } catch {
      setSoldOutDates(new Set());
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    setSavingEdit(true);
    setError(null);
    setNotice(null);

    try {
      const updated = await modifyBooking(booking.bookingRef, {
        contact: contact.trim(),
        guestName: editForm.guestName,
        guestEmail: editForm.guestEmail,
        guestPhone: editForm.guestPhone,
        whatsappNumber: editForm.whatsappNumber || null,
        checkInDate: editForm.checkInDate,
        checkOutDate: editForm.checkOutDate,
      });

      // Keep local lookup contact in sync if the guest corrected their email/phone
      const prevContact = contact.trim().toLowerCase();
      if (prevContact === booking.guestEmail.toLowerCase()) {
        setContact(updated.guestEmail);
      } else if (prevContact.replace(/\s+/g, '') === booking.guestPhone.replace(/\s+/g, '').toLowerCase()) {
        setContact(updated.guestPhone);
      }

      setBooking(updated);
      setIsEditing(false);
      setNotice('Your reservation details and dates have been updated!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update reservation.');
    } finally {
      setSavingEdit(false);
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
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel reservation.');
    } finally {
      setCancelling(false);
    }
  };

  const canModify =
    booking && (booking.bookingStatus === 'CONFIRMED' || booking.bookingStatus === 'PENDING_PAYMENT');

  const previewNights =
    isEditing && editForm.checkInDate && editForm.checkOutDate
      ? calcNights(editForm.checkInDate, editForm.checkOutDate)
      : booking?.nights ?? 1;

  const nightlyRate =
    booking?.category?.basePricePerNight !== undefined
      ? Number(booking.category.basePricePerNight)
      : booking
      ? Number(booking.totalAmount) / Math.max(1, booking.nights)
      : 0;

  const previewTotal = nightlyRate * previewNights;

  return (
    <div className="min-h-screen flex flex-col bg-brand-obsidian text-white">
      <PublicNavbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-10 space-y-6">
        <div className="text-center space-y-2 animate-fade-in-up">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold">Manage, Edit or Cancel Booking</h1>
          <p className="text-xs sm:text-sm text-gray-400">
            Made a typo or need to change your dates? Look up your booking reference to edit your
            guest details, reschedule dates, print your receipt, or cancel.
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
              className="rounded-xl bg-white/5 border border-white/15 px-3.5 py-3 text-sm text-white uppercase placeholder-gray-500 focus:outline-none focus:border-brand-gold"
            />
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Guest Email or Phone"
              className="rounded-xl bg-white/5 border border-white/15 px-3.5 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-gold"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] rounded-xl bg-brand-gold text-brand-obsidian font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:opacity-95 transition"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Retrieve Reservation</span>
          </button>
        </form>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs flex items-center gap-2 animate-fade-in-up">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs flex items-center gap-2 animate-fade-in-up">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {booking && (
          <div className="rounded-3xl bg-brand-card border border-white/15 p-6 space-y-5 animate-fade-in-up">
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

            {!isEditing ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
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
                    <span className="text-gray-400 block">Guest Name</span>
                    <span className="font-semibold">{booking.guestName}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Email &amp; Phone</span>
                    <span className="font-semibold block">{booking.guestEmail}</span>
                    <span className="text-gray-300">{booking.guestPhone}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Stay Dates</span>
                    <span className="font-semibold">
                      {booking.checkInDate.slice(0, 10)} to {booking.checkOutDate.slice(0, 10)} (
                      {booking.nights} night{booking.nights > 1 ? 's' : ''})
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Payment &amp; Total</span>
                    <span className="font-semibold block">
                      {booking.paymentMethod} • {booking.paymentStatus}
                    </span>
                    <span className="font-bold text-brand-gold text-sm">
                      {formatNaira(booking.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-wrap gap-2">
                  {canModify && (
                    <button
                      type="button"
                      onClick={openEditPanel}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-gold text-brand-obsidian text-xs font-bold hover:opacity-95 transition"
                    >
                      <Edit3 className="w-4 h-4" /> Edit Guest Info &amp; Dates
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 text-xs font-semibold hover:border-brand-gold transition"
                  >
                    <Printer className="w-4 h-4" /> Print Receipt
                  </button>

                  {canModify && (
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={handleCancel}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold disabled:opacity-50 transition"
                    >
                      <XCircle className="w-4 h-4" />
                      {cancelling ? 'Cancelling...' : 'Cancel Reservation'}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <form onSubmit={handleSaveEdit} className="space-y-4 animate-fade-in-up">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-lg font-bold text-brand-gold">
                    Edit Guest Info &amp; Reschedule Dates
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Animated Calendar Range Picker */}
                <LuxuryDateRangePicker
                  compact
                  checkIn={editForm.checkInDate}
                  checkOut={editForm.checkOutDate}
                  disabledDates={soldOutDates}
                  onChange={(nextIn, nextOut) =>
                    setEditForm((prev) => ({
                      ...prev,
                      checkInDate: nextIn,
                      checkOutDate: nextOut,
                    }))
                  }
                />

                {/* Guest Info Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase text-brand-gold font-bold">
                      Guest Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.guestName}
                      onChange={(e) => setEditForm({ ...editForm, guestName: e.target.value })}
                      className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-brand-gold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase text-brand-gold font-bold">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={editForm.guestEmail}
                      onChange={(e) => setEditForm({ ...editForm, guestEmail: e.target.value })}
                      className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-brand-gold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase text-brand-gold font-bold">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={editForm.guestPhone}
                      onChange={(e) => setEditForm({ ...editForm, guestPhone: e.target.value })}
                      className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-brand-gold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase text-brand-gold font-bold">
                      WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      value={editForm.whatsappNumber}
                      onChange={(e) => setEditForm({ ...editForm, whatsappNumber: e.target.value })}
                      placeholder="Optional"
                      className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                </div>

                {/* Live Updated Price Summary */}
                <div className="rounded-xl bg-brand-obsidian/80 border border-white/10 p-3.5 flex items-center justify-between text-xs">
                  <span className="text-gray-300">
                    Updated Stay: <strong>{previewNights} night{previewNights > 1 ? 's' : ''}</strong>
                  </span>
                  <span className="text-sm font-bold text-brand-gold">
                    New Total: {formatNaira(previewTotal)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-gold text-brand-obsidian text-xs font-bold hover:opacity-95 disabled:opacity-50"
                  >
                    {savingEdit ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>{savingEdit ? 'Saving...' : 'Save Booking Changes'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2.5 rounded-xl border border-white/15 text-xs font-semibold text-gray-300 hover:text-white"
                  >
                    Cancel Edit
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
