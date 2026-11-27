'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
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
import { LuxuryDateRangePicker } from '@/components/LuxuryDateRangePicker';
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
    <div className="min-h-screen flex flex-col bg-surface-canvas text-ink-primary">
      <PublicNavbar />

      {/* Deep Midnight Navy Hero Banner + Elevated White Search Widget */}
      <section className="relative bg-brand-navy text-ink-inverse overflow-visible">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25 transition-all duration-700"
          style={{ backgroundImage: `url('${settings.heroImageUrl || '/hero-main.jpg'}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-navy/85 via-brand-navy/80 to-brand-navy" />

        <div className="relative max-w-6xl mx-auto px-4 pt-12 pb-20 sm:pt-16 sm:pb-24 space-y-9">
          <div className="text-center max-w-3xl mx-auto space-y-3.5 animate-fade-in-up">
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-brand-gold-subtle text-brand-gold border border-brand-gold/40 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] shadow-sm">
              <Sparkles className="w-3.5 h-3.5" /> {settings.heroBadge}
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-tight text-ink-inverse">
              {settings.heroHeadline}
            </h1>
            <p className="text-xs sm:text-base text-ink-inverse/85 leading-relaxed">
              {settings.heroSubheadline}
            </p>
          </div>

          {/* Elevated Pure Crisp White Search Card */}
          <form
            onSubmit={handleSearch}
            className="animate-fade-in-up bg-surface-card text-ink-primary border border-surface-border rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 relative z-20"
            style={{ animationDelay: '100ms' }}
          >
            {/* Animated Custom Destination Branch Selector (Defaults to None) */}
            <div className="space-y-1 relative" ref={dropdownRef}>
              <label className="text-[10px] uppercase tracking-wider text-ink-muted font-bold flex items-center gap-1">
                <MapPin className="w-3 h-3 text-brand-action" /> Destination Branch
              </label>

              <button
                type="button"
                onClick={() => {
                  setBranchMenuOpen((prev) => !prev);
                  setBranchHint(null);
                }}
                aria-expanded={branchMenuOpen}
                aria-haspopup="listbox"
                className={`w-full min-h-[46px] rounded-xl px-3 text-left text-sm flex items-center justify-between gap-2 transition-all duration-200 border bg-surface-canvas ${
                  branchAttention
                    ? 'animate-shake-attention border-red-500 bg-red-50'
                    : branchMenuOpen
                    ? 'border-brand-action ring-2 ring-brand-action/25 bg-surface-card'
                    : !selectedBranch
                    ? 'border-brand-action/60 hover:border-brand-action animate-action-pulse'
                    : 'border-surface-border hover:border-brand-action bg-surface-card'
                }`}
              >
                <span
                  className={`truncate ${
                    selectedBranch ? 'text-ink-primary font-semibold' : 'text-ink-muted'
                  }`}
                >
                  {selectedBranch
                    ? `${selectedBranch.name} (${selectedBranch.state})`
                    : 'Select a branch...'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-brand-action flex-shrink-0 transition-transform duration-300 ${
                    branchMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {branchHint && (
                <p className="text-[11px] text-red-600 font-semibold pt-0.5 animate-fade-in-up">
                  {branchHint}
                </p>
              )}

              {branchMenuOpen && (
                <div
                  role="listbox"
                  className="animate-dropdown-reveal absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-2xl bg-surface-card border border-surface-border shadow-2xl overflow-hidden p-1.5 space-y-1"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSlug('');
                      setBranchMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-left text-xs flex items-center justify-between transition-all ${
                      !selectedSlug
                        ? 'bg-brand-action-subtle text-brand-action font-bold'
                        : 'text-ink-muted hover:bg-surface-canvas hover:text-ink-primary'
                    }`}
                  >
                    <span>None (Choose destination)</span>
                    {!selectedSlug && <Check className="w-3.5 h-3.5 text-brand-action" />}
                  </button>

                  <div className="h-px bg-surface-border my-1" />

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
                        className={`animate-fade-in-up w-full px-3 py-2.5 rounded-xl text-left transition-all duration-200 flex items-center justify-between gap-2 ${
                          isPicked
                            ? 'bg-brand-action text-ink-inverse font-bold shadow-sm'
                            : 'text-ink-primary hover:bg-brand-action-subtle hover:translate-x-1'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate flex items-center gap-1.5">
                            <MapPin
                              className={`w-3.5 h-3.5 flex-shrink-0 ${
                                isPicked ? 'text-ink-inverse' : 'text-brand-action'
                              }`}
                            />
                            <span>{option.name}</span>
                          </div>
                          <div
                            className={`text-[10px] pl-5 truncate ${
                              isPicked ? 'text-ink-inverse/80' : 'text-ink-muted'
                            }`}
                          >
                            {option.state}
                          </div>
                        </div>
                        {isPicked && <Check className="w-4 h-4 text-ink-inverse flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <LuxuryDateRangePicker
                checkIn={checkIn}
                checkOut={checkOut}
                onChange={(nextIn, nextOut) => {
                  setCheckIn(nextIn);
                  setCheckOut(nextOut);
                }}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-ink-muted font-bold flex items-center gap-1">
                <Users className="w-3 h-3 text-brand-action" /> Guests
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full min-h-[46px] rounded-xl bg-surface-canvas border border-surface-border px-3 text-sm font-semibold text-ink-primary focus:outline-none focus:border-brand-action focus:ring-2 focus:ring-brand-action/25 transition"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} Guest{n > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-brand-action text-ink-inverse font-bold text-xs uppercase tracking-wider hover:bg-brand-action-hover active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-md"
              >
                <Search className="w-4 h-4" />
                <span>{settings.heroCtaText}</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Live Branches Directory on Warm Linen / Ivory Canvas */}
      <section className="max-w-6xl w-full mx-auto px-4 py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-surface-border pb-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-brand-action font-bold">
              {settings.branchesEyebrow}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary mt-1">
              {settings.branchesHeading}
            </h2>
          </div>
          <Link
            href="/manage-booking"
            className="text-xs font-bold text-brand-action hover:text-brand-action-hover hover:underline inline-flex items-center gap-1 transition"
          >
            Manage Bookings <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-64 rounded-2xl bg-surface-card border border-surface-border animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(branches.length > 0
              ? branches
              : [
                  {
                    id: 'fallback-dmt',
                    slug: 'damaturu',
                    name: 'Damaturu Branch',
                    state: 'Yobe State',
                    address: 'Damaturu, Yobe State',
                    phone: settings.contactPhone,
                    email: settings.contactEmail,
                    description:
                      'Flagship full-service hotel with 8 room categories from Economy to Signature Suites.',
                    heroImage: '/hero-main.jpg',
                    galleryImages: [],
                    policies: {},
                    isActive: true,
                    createdAt: '',
                  },
                  {
                    id: 'fallback-gmb',
                    slug: 'gombe',
                    name: 'Gombe Branch',
                    state: 'Gombe State',
                    address: 'Gombe, Gombe State',
                    phone: settings.contactPhone,
                    email: settings.contactEmail,
                    description:
                      'Premier executive destination in central Gombe tailored for corporate and VIP travelers.',
                    heroImage: '/experience-story.jpg',
                    galleryImages: [],
                    policies: {},
                    isActive: true,
                    createdAt: '',
                  },
                ]
            ).map((branch, idx) => (
              <Link
                key={branch.id}
                href={`/branches/${branch.slug}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
                style={{ animationDelay: `${idx * 80}ms` }}
                className="animate-fade-in-up group rounded-2xl overflow-hidden bg-surface-card border border-surface-border hover:border-brand-action hover:-translate-y-1 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
              >
                <div
                  className="h-52 bg-cover bg-center relative overflow-hidden"
                  style={{ backgroundImage: `url('${branch.heroImage || '/hero-main.jpg'}')` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/65 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-brand-gold-subtle border border-brand-gold/40 text-[10px] font-bold uppercase tracking-wider text-brand-gold shadow-sm">
                    {branch.state}
                  </span>
                </div>
                <div className="p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-ink-primary flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-brand-action flex-shrink-0" />
                      {branch.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-ink-muted mt-2 leading-relaxed">
                      {branch.description || branch.address}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-surface-border flex items-center justify-between text-xs">
                    <span className="text-ink-muted font-medium">{branch.phone}</span>
                    <span className="text-brand-action font-bold inline-flex items-center gap-1 group-hover:text-brand-action-hover transition">
                      View Rooms{' '}
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Hospitality Pillars */}
      <section className="max-w-6xl w-full mx-auto px-4 pb-14">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {settings.highlights.map((item, idx) => {
            const icons = [Shield, Zap, Wifi, Sparkles];
            const Icon = icons[idx % icons.length];
            return (
              <div
                key={`${item.title}-${idx}`}
                className="rounded-2xl bg-surface-card border border-surface-border border-t-2 border-t-brand-action/60 p-4 sm:p-5 space-y-2 shadow-sm hover:border-brand-action hover:-translate-y-0.5 transition-all duration-300"
              >
                <div className="w-9 h-9 rounded-xl bg-brand-action-subtle text-brand-action flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="font-bold text-xs sm:text-sm text-ink-primary">{item.title}</div>
                <p className="text-[11px] text-ink-muted leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
