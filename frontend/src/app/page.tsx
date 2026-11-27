'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Calendar,
  MapPin,
  Search,
  Shield,
  Sparkles,
  Users,
  Wifi,
  Zap,
} from 'lucide-react';
import { Branch } from '@citystar/shared';
import { fetchPublicBranches } from '@/lib/api';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';

function getDateOffset(days: number): string {
  const d = new Date(Date.now() + days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export default function HomePage() {
  const router = useRouter();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedSlug, setSelectedSlug] = useState('damaturu');
  const [checkIn, setCheckIn] = useState(getDateOffset(0));
  const [checkOut, setCheckOut] = useState(getDateOffset(1));
  const [guests, setGuests] = useState(2);

  useEffect(() => {
    fetchPublicBranches()
      .then((data) => {
        setBranches(data);
        if (data.length > 0) setSelectedSlug(data[0].slug);
      })
      .catch(() => setBranches([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams({
      checkIn,
      checkOut,
      guests: String(guests),
    });
    router.push(`/branches/${encodeURIComponent(selectedSlug)}?${qs.toString()}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-obsidian text-white">
      <PublicNavbar />

      {/* Mobile-First Hero + Above-the-Fold Search Widget */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{ backgroundImage: "url('/hero-main.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-obsidian/70 via-brand-obsidian/80 to-brand-obsidian" />

        <div className="relative max-w-6xl mx-auto px-4 pt-10 pb-14 sm:pt-16 sm:pb-20 space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-brand-gold/15 border border-brand-gold/30 text-brand-gold text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em]">
              <Sparkles className="w-3.5 h-3.5" /> Damaturu • Gombe • Expanding Nationwide
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-tight">
              Luxury Hospitality, Built for Effortless Stays.
            </h1>
            <p className="text-xs sm:text-base text-gray-300 leading-relaxed">
              Select your destination branch and dates to view live room category availability with
              instant online confirmation or pay-at-hotel flexibility.
            </p>
          </div>

          {/* Search Bar Card */}
          <form
            onSubmit={handleSearch}
            className="bg-brand-card/95 border border-white/15 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-brand-gold font-bold flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Destination Branch
              </label>
              <select
                value={selectedSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-white/5 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-brand-gold"
              >
                {branches.length > 0 ? (
                  branches.map((b) => (
                    <option key={b.id} value={b.slug} className="bg-brand-obsidian text-white">
                      {b.name} ({b.state})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="damaturu" className="bg-brand-obsidian text-white">
                      Damaturu Branch (Yobe State)
                    </option>
                    <option value="gombe" className="bg-brand-obsidian text-white">
                      Gombe Branch (Gombe State)
                    </option>
                  </>
                )}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-brand-gold font-bold flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Check-In
              </label>
              <input
                type="date"
                required
                min={getDateOffset(0)}
                value={checkIn}
                onChange={(e) => {
                  const nextIn = e.target.value;
                  setCheckIn(nextIn);
                  if (nextIn >= checkOut) {
                    const d = new Date(`${nextIn}T00:00:00Z`);
                    d.setUTCDate(d.getUTCDate() + 1);
                    setCheckOut(d.toISOString().slice(0, 10));
                  }
                }}
                className="w-full min-h-[46px] rounded-xl bg-white/5 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-brand-gold font-bold flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Check-Out
              </label>
              <input
                type="date"
                required
                min={checkIn}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-white/5 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-brand-gold font-bold flex items-center gap-1">
                <Users className="w-3 h-3" /> Guests
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full min-h-[46px] rounded-xl bg-white/5 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-brand-gold"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n} className="bg-brand-obsidian text-white">
                    {n} Guest{n > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-brand-gold text-brand-obsidian font-bold text-xs uppercase tracking-wider hover:opacity-95 transition flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>Check Availability</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Live Branches Directory */}
      <section className="max-w-6xl w-full mx-auto px-4 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-brand-gold font-bold">
              Our Locations
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1">
              Explore Travel View Hotel Properties
            </h2>
          </div>
          <Link
            href="/manage-booking"
            className="text-xs font-semibold text-brand-gold hover:underline inline-flex items-center gap-1"
          >
            Already booked? Manage or cancel reservation <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-brand-card border border-white/10 animate-pulse" />
            ))}
          </div>
        ) : branches.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                slug: 'damaturu',
                name: 'Damaturu Branch',
                state: 'Yobe State',
                desc: 'Flagship full-service hotel with 8 room categories from Economy to Signature Suites.',
                img: '/hero-main.jpg',
              },
              {
                slug: 'gombe',
                name: 'Gombe Branch',
                state: 'Gombe State',
                desc: 'Premier executive destination in central Gombe tailored for corporate and VIP travelers.',
                img: '/experience-story.jpg',
              },
            ].map((b) => (
              <Link
                key={b.slug}
                href={`/branches/${b.slug}`}
                className="group rounded-2xl overflow-hidden bg-brand-card border border-white/10 hover:border-brand-gold/60 transition flex flex-col"
              >
                <div
                  className="h-44 bg-cover bg-center group-hover:scale-105 transition duration-500"
                  style={{ backgroundImage: `url('${b.img}')` }}
                />
                <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-brand-gold font-bold">
                      {b.state}
                    </div>
                    <h3 className="font-serif text-xl font-bold mt-0.5">{b.name}</h3>
                    <p className="text-xs text-gray-300 mt-1.5 leading-relaxed">{b.desc}</p>
                  </div>
                  <div className="pt-3 text-xs font-bold text-brand-gold inline-flex items-center gap-1">
                    Browse Room Categories <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {branches.map((branch) => (
              <Link
                key={branch.id}
                href={`/branches/${branch.slug}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
                className="group rounded-2xl overflow-hidden bg-brand-card border border-white/10 hover:border-brand-gold/60 transition flex flex-col"
              >
                <div
                  className="h-48 bg-cover bg-center relative"
                  style={{ backgroundImage: `url('${branch.heroImage || '/hero-main.jpg'}')` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-card via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-brand-obsidian/80 border border-brand-gold/40 text-[10px] font-bold uppercase tracking-wider text-brand-gold">
                    {branch.state}
                  </span>
                </div>
                <div className="p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-xl font-bold flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-brand-gold flex-shrink-0" />
                      {branch.name}
                    </h3>
                    <p className="text-xs text-gray-300 mt-2 leading-relaxed">
                      {branch.description || branch.address}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="text-gray-400">{branch.phone}</span>
                    <span className="text-brand-gold font-bold inline-flex items-center gap-1">
                      View Rooms <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Hospitality Pillars */}
      <section className="max-w-6xl w-full mx-auto px-4 py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { icon: Shield, title: '24/7 Armed Security', desc: 'Controlled perimeter access at every branch.' },
            { icon: Zap, title: 'Uninterrupted Power', desc: 'Grid, solar & backup standby generators.' },
            { icon: Wifi, title: 'High-Speed Fiber Wi-Fi', desc: 'Work-ready connectivity across all suites.' },
            { icon: Sparkles, title: 'Guaranteed Clean Rooms', desc: 'Real-time housekeeping verification before check-in.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl bg-brand-card border border-white/10 p-4 space-y-2">
                <Icon className="w-5 h-5 text-brand-gold" />
                <div className="font-bold text-xs sm:text-sm text-white">{item.title}</div>
                <p className="text-[11px] text-gray-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
