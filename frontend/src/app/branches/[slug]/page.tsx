'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  Users,
} from 'lucide-react';
import { Branch } from '@citystar/shared';
import { AvailableCategoryItem, fetchAvailability, fetchBranchBySlug } from '@/lib/api';
import { formatNaira } from '@/lib/utils';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';

function getDateOffset(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

function BranchDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = String(params.slug || '');

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || getDateOffset(0));
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || getDateOffset(1));
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || '2'));

  const [branch, setBranch] = useState<Branch | null>(null);
  const [categories, setCategories] = useState<AvailableCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBranchAndAvailability = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [branchData, availData] = await Promise.all([
        fetchBranchBySlug(slug),
        fetchAvailability({ branchSlug: slug, checkIn, checkOut, guests }),
      ]);
      setBranch(branchData);
      setCategories(availData.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load branch details.');
    } finally {
      setLoading(false);
    }
  }, [slug, checkIn, checkOut, guests]);

  useEffect(() => {
    if (slug) loadBranchAndAvailability();
  }, [slug, loadBranchAndAvailability]);

  return (
    <div className="min-h-screen flex flex-col bg-brand-obsidian text-white">
      <PublicNavbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Branch Banner */}
        <section className="relative rounded-3xl overflow-hidden border border-white/10 bg-brand-card">
          <div
            className="h-52 sm:h-64 bg-cover bg-center"
            style={{ backgroundImage: `url('${branch?.heroImage || '/hero-main.jpg'}')` }}
          >
            <div className="w-full h-full bg-gradient-to-t from-brand-card via-brand-obsidian/50 to-transparent flex flex-col justify-end p-5 sm:p-8">
              <span className="text-[11px] uppercase tracking-[0.2em] text-brand-gold font-bold">
                {branch?.state || 'Nigeria'}
              </span>
              <h1 className="font-serif text-2xl sm:text-4xl font-bold mt-1">
                {branch?.name || `${slug.charAt(0).toUpperCase() + slug.slice(1)} Branch`}
              </h1>
              {branch && (
                <div className="flex flex-wrap gap-4 mt-2 text-xs text-gray-300">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-brand-gold" /> {branch.address}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-brand-gold" /> {branch.phone}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Live Date & Guest Filter Bar */}
          <div className="p-4 sm:p-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-3 bg-brand-obsidian/50">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-brand-gold font-bold flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Check-In
              </label>
              <input
                type="date"
                min={getDateOffset(0)}
                value={checkIn}
                onChange={(e) => {
                  const val = e.target.value;
                  setCheckIn(val);
                  if (val >= checkOut) {
                    const next = new Date(`${val}T00:00:00Z`);
                    next.setUTCDate(next.getUTCDate() + 1);
                    setCheckOut(next.toISOString().slice(0, 10));
                  }
                }}
                className="w-full min-h-[44px] rounded-xl bg-white/5 border border-white/15 px-3 text-sm text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-brand-gold font-bold flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Check-Out
              </label>
              <input
                type="date"
                min={checkIn}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-white/5 border border-white/15 px-3 text-sm text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-brand-gold font-bold flex items-center gap-1">
                <Users className="w-3 h-3" /> Guests
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl bg-white/5 border border-white/15 px-3 text-sm text-white"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n} className="bg-brand-obsidian">
                    {n} Guest{n > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={loadBranchAndAvailability}
                className="w-full min-h-[44px] rounded-xl bg-brand-gold text-brand-obsidian font-bold text-xs uppercase tracking-wider hover:opacity-95 transition"
              >
                Refresh Availability
              </button>
            </div>
          </div>
        </section>

        {/* Room Categories List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl sm:text-2xl font-bold">Room Categories</h2>
            <span className="text-xs text-gray-400">
              Physical room numbers are assigned by Front Desk at check-in
            </span>
          </div>

          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-brand-gold text-sm">
              <Loader2 className="w-5 h-5 animate-spin" /> Checking real-time inventory...
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-2xl bg-brand-card border border-white/10 p-8 text-center text-sm text-gray-400">
              No room categories match {guests} guest(s) at this branch.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-2xl overflow-hidden bg-brand-card border border-white/10 flex flex-col justify-between hover:border-brand-gold/50 transition"
                >
                  <div>
                    <div
                      className="h-44 bg-cover bg-center relative"
                      style={{
                        backgroundImage: `url('${cat.images?.[0] || '/hero-main.jpg'}')`,
                      }}
                    >
                      <span
                        className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          cat.isAvailable
                            ? 'bg-emerald-500/90 text-white'
                            : 'bg-red-600/90 text-white'
                        }`}
                      >
                        {cat.isAvailable
                          ? `${cat.availableCount} room${cat.availableCount > 1 ? 's' : ''} left for your dates`
                          : 'Sold Out for selected dates'}
                      </span>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-lg font-bold text-white">{cat.name}</h3>
                        <div className="text-right flex-shrink-0">
                          <div className="text-base font-bold text-brand-gold">
                            {formatNaira(cat.basePricePerNight)}
                          </div>
                          <div className="text-[10px] text-gray-400">per night</div>
                        </div>
                      </div>

                      <p className="text-xs text-gray-300 leading-relaxed line-clamp-2">
                        {cat.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {cat.amenities.slice(0, 4).map((am) => (
                          <span
                            key={am}
                            className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] text-gray-300"
                          >
                            {am}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-gray-400 inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> Up to {cat.maxGuests} guests
                    </span>

                    <Link
                      href={`/branches/${slug}/rooms/${cat.slug}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
                      className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                        cat.isAvailable
                          ? 'bg-brand-gold text-brand-obsidian hover:opacity-95'
                          : 'bg-white/10 text-gray-400 hover:bg-white/15'
                      }`}
                    >
                      <span>{cat.isAvailable ? 'Reserve Category' : 'Check Other Dates'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Branch Photo Gallery */}
        {branch?.galleryImages && branch.galleryImages.length > 1 && (
          <section className="space-y-3">
            <h2 className="font-serif text-lg sm:text-xl font-bold text-white">
              Property Gallery
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {branch.galleryImages.map((imgUrl, idx) => (
                <div
                  key={`${imgUrl.slice(0, 32)}-${idx}`}
                  className="h-36 sm:h-44 rounded-2xl bg-cover bg-center border border-white/10"
                  style={{ backgroundImage: `url('${imgUrl}')` }}
                />
              ))}
            </div>
          </section>
        )}

        {/* Policies Card */}
        {branch?.policies && (
          <section className="rounded-2xl bg-brand-card border border-white/10 p-5 sm:p-6 space-y-3">
            <h3 className="font-serif text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-brand-gold" /> Branch Policies
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-gray-300">
              <div>
                <div className="text-brand-gold font-bold uppercase text-[10px]">Check-In / Out</div>
                <p className="mt-1">
                  Check-in from {branch.policies.checkInTime || '14:00'} • Check-out by{' '}
                  {branch.policies.checkOutTime || '12:00'}
                </p>
              </div>
              <div>
                <div className="text-brand-gold font-bold uppercase text-[10px]">Cancellation</div>
                <p className="mt-1">
                  {branch.policies.cancellationPolicy ||
                    'Free cancellation up to 24 hours before arrival.'}
                </p>
              </div>
              <div>
                <div className="text-brand-gold font-bold uppercase text-[10px]">Payment Options</div>
                <p className="mt-1">
                  Paystack Online (Card / Transfer / USSD)
                  {branch.policies.allowPayAtHotel !== false ? ' & Pay at Hotel' : ''}.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}

export default function BranchDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-obsidian flex items-center justify-center text-brand-gold">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      }
    >
      <BranchDetailContent />
    </Suspense>
  );
}
