'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Branch } from '@citystar/shared';
import {
  AvailableCategoryItem,
  BookingRecord,
  createCustomerBooking,
  fetchAvailability,
  fetchAvailabilityCalendar,
  fetchBranchBySlug,
} from '@/lib/api';
import { formatNaira } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';

function getDateOffset(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

function calcNights(checkIn: string, checkOut: string): number {
  const diff = new Date(`${checkOut}T00:00:00Z`).getTime() - new Date(`${checkIn}T00:00:00Z`).getTime();
  return Math.max(1, Math.round(diff / 86_400_000));
}

function RoomCategoryCheckoutContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const slug = String(params.slug || '');
  const categorySlug = String(params.categorySlug || '');

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || getDateOffset(0));
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || getDateOffset(1));
  const [branch, setBranch] = useState<Branch | null>(null);
  const [category, setCategory] = useState<AvailableCategoryItem | null>(null);
  const [calendarDays, setCalendarDays] = useState<Array<{ date: string; available: number }>>([]);
  const [soldOutSet, setSoldOutSet] = useState<Set<string>>(new Set());
  const [activeImage, setActiveImage] = useState(0);

  // Guest checkout form
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'PAYSTACK' | 'PAY_AT_HOTEL'>('PAYSTACK');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (user) {
      setGuestEmail((prev) => prev || user.email);
      setGuestName((prev) => prev || user.fullName || '');
    }
  }, [user]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [branchData, availData] = await Promise.all([
        fetchBranchBySlug(slug),
        fetchAvailability({ branchSlug: slug, checkIn, checkOut, guests: 1 }),
      ]);
      setBranch(branchData);
      const matched = availData.categories.find((c) => c.slug === categorySlug) || null;
      setCategory(matched);

      if (matched) {
        const cal = await fetchAvailabilityCalendar(branchData.id, matched.id, 30);
        setCalendarDays(cal.days.map((d) => ({ date: d.date, available: d.available })));
        setSoldOutSet(new Set(cal.soldOutDates));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load room category.');
    } finally {
      setLoading(false);
    }
  }, [slug, categorySlug, checkIn, checkOut]);

  useEffect(() => {
    if (slug && categorySlug) loadData();
  }, [slug, categorySlug, loadData]);

  const nights = calcNights(checkIn, checkOut);
  const totalAmount = category ? category.basePricePerNight * nights : 0;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branch || !category) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await createCustomerBooking({
        branchId: branch.id,
        categoryId: category.id,
        guestName,
        guestEmail,
        guestPhone,
        whatsappNumber: whatsappNumber || guestPhone,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        paymentMethod,
      });

      if (paymentMethod === 'PAYSTACK' && res.paystack?.authorizationUrl) {
        window.location.href = res.paystack.authorizationUrl;
        return;
      }

      setConfirmedBooking(res.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reservation failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-obsidian text-white">
      <PublicNavbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 sm:py-10 space-y-6">
        <Link
          href={`/branches/${slug}`}
          className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-brand-gold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to {branch?.name || slug}
        </Link>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-brand-gold text-sm">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading suite category...
          </div>
        ) : !category || !branch ? (
          <div className="rounded-2xl bg-brand-card border border-white/10 p-8 text-center text-sm text-gray-400">
            Room category not found.
          </div>
        ) : confirmedBooking ? (
          <div className="max-w-xl mx-auto rounded-3xl bg-brand-card border border-emerald-500/40 p-6 sm:p-8 space-y-5 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <div className="space-y-1">
              <h1 className="font-serif text-2xl font-bold text-white">Reservation Confirmed!</h1>
              <p className="text-xs text-gray-300">
                Present this booking reference at {branch.name} Front Desk for physical room assignment.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-brand-obsidian border border-dashed border-brand-gold/50">
              <div className="text-[10px] uppercase tracking-[0.2em] text-gray-400">
                Booking Reference
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-black text-brand-gold tracking-widest mt-1">
                {confirmedBooking.bookingRef}
              </div>
            </div>
            <div className="text-xs text-left space-y-2 border-t border-white/10 pt-4">
              <div className="flex justify-between">
                <span className="text-gray-400">Category</span>
                <span className="font-semibold">{category.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Dates</span>
                <span className="font-semibold">
                  {checkIn} to {checkOut} ({nights} night{nights > 1 ? 's' : ''})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Payment Method</span>
                <span className="font-semibold">{confirmedBooking.paymentMethod}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-brand-gold pt-2 border-t border-white/10">
                <span>Total Amount</span>
                <span>{formatNaira(confirmedBooking.totalAmount)}</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Link
                href="/manage-booking"
                className="flex-1 py-3 rounded-xl bg-brand-gold text-brand-obsidian text-xs font-bold"
              >
                Manage / Print Receipt
              </Link>
              <Link
                href={`/branches/${slug}`}
                className="flex-1 py-3 rounded-xl border border-white/15 text-xs font-semibold"
              >
                Back to Branch
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Gallery, Details & 30-Day Availability Calendar */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-3xl overflow-hidden border border-white/10 bg-brand-card">
                <div
                  className="h-64 sm:h-80 bg-cover bg-center"
                  style={{
                    backgroundImage: `url('${category.images?.[activeImage] || '/hero-main.jpg'}')`,
                  }}
                />
                {category.images.length > 1 && (
                  <div className="p-3 flex gap-2 overflow-x-auto bg-brand-obsidian/60">
                    {category.images.map((img, idx) => (
                      <button
                        key={img}
                        type="button"
                        onClick={() => setActiveImage(idx)}
                        className={`w-16 h-12 rounded-lg bg-cover bg-center border-2 flex-shrink-0 ${
                          idx === activeImage ? 'border-brand-gold' : 'border-transparent opacity-60'
                        }`}
                        style={{ backgroundImage: `url('${img}')` }}
                      />
                    ))}
                  </div>
                )}

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-brand-gold font-bold">
                        {branch.name}
                      </span>
                      <h1 className="font-serif text-2xl sm:text-3xl font-bold mt-0.5">
                        {category.name}
                      </h1>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold text-brand-gold">
                        {formatNaira(category.basePricePerNight)}
                      </div>
                      <div className="text-[11px] text-gray-400">per night</div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                    {category.description}
                  </p>

                  <div className="flex items-center gap-4 text-xs text-gray-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-brand-gold" /> Max {category.maxGuests} Guests
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        category.isAvailable
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {category.isAvailable
                        ? `${category.availableCount} rooms left for selected dates`
                        : 'Sold Out for selected dates'}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-white/10">
                    <div className="text-[11px] uppercase tracking-wider text-gray-400 font-bold mb-2">
                      Included Amenities
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {category.amenities.map((am) => (
                        <span
                          key={am}
                          className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-200"
                        >
                          {am}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 30-Day Live Availability Calendar (Blocks Sold-Out Dates) */}
              <div className="rounded-2xl bg-brand-card border border-white/10 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sm flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-brand-gold" /> Live 30-Day Availability Calendar
                  </h2>
                  <span className="text-[11px] text-gray-400">Tap an available date to set check-in</span>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                  {calendarDays.map((day) => {
                    const isSoldOut = day.available <= 0 || soldOutSet.has(day.date);
                    const isSelected = day.date >= checkIn && day.date < checkOut;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        disabled={isSoldOut}
                        onClick={() => {
                          setCheckIn(day.date);
                          const next = new Date(`${day.date}T00:00:00Z`);
                          next.setUTCDate(next.getUTCDate() + 1);
                          setCheckOut(next.toISOString().slice(0, 10));
                        }}
                        className={`p-2 rounded-xl border text-center transition ${
                          isSoldOut
                            ? 'bg-red-950/30 border-red-900/40 text-red-400/60 line-through cursor-not-allowed'
                            : isSelected
                            ? 'bg-brand-gold text-brand-obsidian border-brand-gold font-bold'
                            : 'bg-white/5 border-white/10 text-white hover:border-brand-gold'
                        }`}
                      >
                        <div className="text-[11px] font-semibold">{day.date.slice(5)}</div>
                        <div className="text-[9px] opacity-80">
                          {isSoldOut ? 'Full' : `${day.available} left`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Sticky Checkout Card */}
            <div className="lg:col-span-5">
              <form
                onSubmit={handleCheckout}
                className="sticky top-20 rounded-3xl bg-brand-card border border-white/15 p-5 sm:p-6 space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h2 className="font-serif text-xl font-bold">Reserve {category.name}</h2>
                  <ShieldCheck className="w-5 h-5 text-brand-gold" />
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase text-brand-gold font-bold">Check-In</label>
                    <input
                      type="date"
                      required
                      min={getDateOffset(0)}
                      value={checkIn}
                      onChange={(e) => {
                        setCheckIn(e.target.value);
                        if (e.target.value >= checkOut) {
                          const d = new Date(`${e.target.value}T00:00:00Z`);
                          d.setUTCDate(d.getUTCDate() + 1);
                          setCheckOut(d.toISOString().slice(0, 10));
                        }
                      }}
                      className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase text-brand-gold font-bold">Check-Out</label>
                    <input
                      type="date"
                      required
                      min={checkIn}
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Guest Full Name"
                    className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-gray-500"
                  />
                  <input
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="Email Address (for booking receipt)"
                    className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-gray-500"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="tel"
                      required
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="Phone Number (+234...)"
                      className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-gray-500"
                    />
                    <input
                      type="tel"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="WhatsApp (optional)"
                      className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-gray-500"
                    />
                  </div>
                </div>

                {/* Payment Method */}
                <div className="space-y-2">
                  <div className="text-[10px] uppercase tracking-wider text-brand-gold font-bold">
                    Payment Option
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('PAYSTACK')}
                      className={`p-3 rounded-xl border text-left text-xs transition ${
                        paymentMethod === 'PAYSTACK'
                          ? 'bg-brand-gold/15 border-brand-gold text-white font-bold'
                          : 'bg-white/5 border-white/10 text-gray-300'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 text-brand-gold mb-1" />
                      <div>Pay Online</div>
                      <div className="text-[10px] text-gray-400 font-normal">Paystack (10-min hold)</div>
                    </button>
                    {branch.policies?.allowPayAtHotel !== false && (
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('PAY_AT_HOTEL')}
                        className={`p-3 rounded-xl border text-left text-xs transition ${
                          paymentMethod === 'PAY_AT_HOTEL'
                            ? 'bg-brand-gold/15 border-brand-gold text-white font-bold'
                            : 'bg-white/5 border-white/10 text-gray-300'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 mb-1" />
                        <div>Pay at Hotel</div>
                        <div className="text-[10px] text-gray-400 font-normal">Cash / POS on arrival</div>
                      </button>
                    )}
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="rounded-xl bg-brand-obsidian/70 border border-white/10 p-3.5 text-xs space-y-1.5">
                  <div className="flex justify-between text-gray-300">
                    <span>
                      {formatNaira(category.basePricePerNight)} &times; {nights} night
                      {nights > 1 ? 's' : ''}
                    </span>
                    <span>{formatNaira(totalAmount)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-brand-gold pt-1.5 border-t border-white/10">
                    <span>Total Due</span>
                    <span>{formatNaira(totalAmount)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !category.isAvailable}
                  className="w-full min-h-[48px] rounded-xl bg-brand-gold text-brand-obsidian font-bold text-xs uppercase tracking-wider hover:opacity-95 disabled:opacity-40 transition flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Locking Inventory...
                    </>
                  ) : !category.isAvailable ? (
                    <span>Sold Out for Selected Dates</span>
                  ) : (
                    <span>
                      {paymentMethod === 'PAYSTACK'
                        ? 'Proceed to Paystack Checkout'
                        : 'Confirm Pay-at-Hotel Reservation'}
                    </span>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}

export default function RoomCategoryCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-obsidian flex items-center justify-center text-brand-gold">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      }
    >
      <RoomCategoryCheckoutContent />
    </Suspense>
  );
}
