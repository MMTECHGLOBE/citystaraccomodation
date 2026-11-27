'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ChevronDown,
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
import { useSiteSettings } from '@/context/SiteSettingsContext';

function getDateOffset(days: number): string {
  const d = new Date(Date.now() + days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

const FALLBACK_BRANCH_OPTIONS = [
  { id: 'fallback-damaturu', slug: 'damaturu', name: 'Damaturu Branch', state: 'Yobe State' },
  { id: 'fallback-gombe', slug: 'gombe', name: 'Gombe Branch', state: 'Gombe State' },
];

export default function HomePage() {
  const router = useRouter();
  const { settings } = useSiteSettings();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  // Strictly unselected by default — guest must consciously pick a branch
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [branchAttention, setBranchAttention] = useState(false);
  const [branchHint, setBranchHint] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [checkIn, setCheckIn] = useState(getDateOffset(0));
  const [checkOut, setCheckOut] = useState(getDateOffset(1));
  const [guests, setGuests] = useState(2);

  useEffect(() => {
    fetchPublicBranches()
      .then((data) => setBranches(data))
      .catch(() => setBranches([]))
      .finally(() => setLoading(false));
  }, []);

  // Close custom branch dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setBranchMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const branchOptions =
    branches.length > 0
      ? branches.map((b) => ({ id: b.id, slug: b.slug, name: b.name, state: b.state }))
      : FALLBACK_BRANCH_OPTIONS;

  const selectedBranch = branchOptions.find((b) => b.slug === selectedSlug) || null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlug) {
      setBranchHint('Please choose a destination branch first');
      setBranchAttention(true);
      setBranchMenuOpen(true);
      setTimeout(() => setBranchAttention(false), 500);
      return;
    }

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

      {/* Mobile-First Hero + Above-the-Fold Animated Search Widget */}
      <section className="relative overflow-visible">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 transition-all duration-700"
          style={{ backgroundImage: `url('${settings.heroImageUrl || '/hero-main.jpg'}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-obsidian/70 via-brand-obsidian/80 to-brand-obsidian" />

        <div className="relative max-w-6xl mx-auto px-4 pt-10 pb-14 sm:pt-16 sm:pb-20 space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 animate-fade-in-up">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-brand-gold/15 border border-brand-gold/30 text-brand-gold text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em]">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" /> {settings.heroBadge}
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-tight">
              {settings.heroHeadline}
            </h1>
            <p className="text-xs sm:text-base text-gray-300 leading-relaxed">
              {settings.heroSubheadline}
            </p>
          </div>

          {/* Search Bar Card */}
          <form
            onSubmit={handleSearch}
            className="animate-fade-in-up bg-brand-card/95 border border-white/15 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 relative z-20"
            style={{ animationDelay: '100ms' }}
          >
            {/* Animated Custom Destination Branch Selector (Defaults to None) */}
            <div className="space-y-1 relative" ref={dropdownRef}>
              <label className="text-[10px] uppercase tracking-wider text-brand-gold font-bold flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Destination Branch
              </label>

              <button
                type="button"
                onClick={() => {
                  setBranchMenuOpen((prev) => !prev);
                  setBranchHint(null);
                }}
                aria-expanded={branchMenuOpen}
                aria-haspopup="listbox"
                className={`w-full min-h-[46px] rounded-xl px-3 text-left text-sm flex items-center justify-between gap-2 transition-all duration-200 border ${
                  branchAttention
                    ? 'animate-shake-attention border-red-400 bg-red-500/10'
                    : branchMenuOpen
                    ? 'border-brand-gold bg-white/10 shadow-[0_0_20px_rgba(212,175,55,0.2)]'
                    : !selectedBranch
                    ? 'border-brand-gold/55 bg-white/5 hover:border-brand-gold animate-gold-pulse'
                    : 'border-white/20 bg-white/10 hover:border-brand-gold/70'
                }`}
              >
                <span className={`truncate ${selectedBranch ? 'text-white font-semibold' : 'text-gray-400'}`}>
                  {selectedBranch
                    ? `${selectedBranch.name} (${selectedBranch.state})`
                    : 'Select a branch...'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-brand-gold flex-shrink-0 transition-transform duration-300 ${
                    branchMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {branchHint && (
                <p className="text-[11px] text-amber-300 font-medium pt-0.5 animate-fade-in-up">
                  {branchHint}
                </p>
              )}

              {/* Animated Dropdown Panel */}
              {branchMenuOpen && (
                <div
                  role="listbox"
                  className="animate-dropdown-reveal absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-2xl bg-[#0D1424] border border-brand-gold/35 shadow-[0_18px_45px_rgba(0,0,0,0.65)] overflow-hidden p-1.5 space-y-1"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSlug('');
                      setBranchMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-left text-xs flex items-center justify-between transition-all ${
                      !selectedSlug
                        ? 'bg-white/10 text-brand-gold font-bold'
                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span>None (Choose destination)</span>
                    {!selectedSlug && <Check className="w-3.5 h-3.5 text-brand-gold" />}
                  </button>

                  <div className="h-px bg-white/10 my-1" />

                  {branchOptions.map((option, idx) => {
                    const isPicked = selectedSlug === option.slug;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setSelectedSlug(option.slug);
                          setBranchHint(null);
                          setBranchMenuOpen(false);
                        }}
                        style={{ animationDelay: `${idx * 45}ms` }}
                        className={`animate-fade-in-up w-full px-3 py-2.5 rounded-xl text-left transition-all duration-200 flex items-center justify-between gap-2 group ${
                          isPicked
                            ? 'bg-brand-gold text-brand-obsidian font-bold shadow-md'
                            : 'text-white hover:bg-white/10 hover:translate-x-1'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate flex items-center gap-1.5">
                            <MapPin
                              className={`w-3.5 h-3.5 flex-shrink-0 ${
                                isPicked ? 'text-brand-obsidian' : 'text-brand-gold'
                              }`}
                            />
                            <span>{option.name}</span>
                          </div>
                          <div
                            className={`text-[10px] pl-5 truncate ${
                              isPicked ? 'text-brand-obsidian/80' : 'text-gray-400'
                            }`}
                          >
                            {option.state}
                          </div>
                        </div>
                        {isPicked && <Check className="w-4 h-4 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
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
                className="w-full min-h-[46px] rounded-xl bg-white/5 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-brand-gold transition-colors"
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
                className="w-full min-h-[46px] rounded-xl bg-white/5 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-brand-gold transition-colors"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-brand-gold font-bold flex items-center gap-1">
                <Users className="w-3 h-3" /> Guests
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full min-h-[46px] rounded-xl bg-white/5 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-brand-gold transition-colors"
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
                className="w-full min-h-[46px] rounded-xl bg-brand-gold text-brand-obsidian font-bold text-xs uppercase tracking-wider hover:opacity-95 hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-lg"
              >
                <Search className="w-4 h-4" />
                <span>{settings.heroCtaText}</span>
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
              {settings.branchesEyebrow}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1">
              {settings.branchesHeading}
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
                className="group rounded-2xl overflow-hidden bg-brand-card border border-white/10 hover:border-brand-gold/60 hover:-translate-y-1 transition-all duration-300 flex flex-col"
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
                    Browse Room Categories <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {branches.map((branch, idx) => (
              <Link
                key={branch.id}
                href={`/branches/${branch.slug}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
                style={{ animationDelay: `${idx * 80}ms` }}
                className="animate-fade-in-up group rounded-2xl overflow-hidden bg-brand-card border border-white/10 hover:border-brand-gold/60 hover:-translate-y-1 transition-all duration-300 flex flex-col"
              >
                <div
                  className="h-48 bg-cover bg-center relative overflow-hidden"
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
                      View Rooms <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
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
          {settings.highlights.map((item, idx) => {
            const icons = [Shield, Zap, Wifi, Sparkles];
            const Icon = icons[idx % icons.length];
            return (
              <div
                key={`${item.title}-${idx}`}
                className="rounded-2xl bg-brand-card border border-white/10 p-4 space-y-2 hover:border-brand-gold/40 hover:-translate-y-0.5 transition-all duration-300"
              >
                <Icon className="w-5 h-5 text-brand-gold" />
                <div className="font-bold text-xs sm:text-sm text-white">{item.title}</div>
                <p className="text-[11px] text-gray-400 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
