'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  Users,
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

const FEATURE_SLIDES = [
  {
    src: '/hero-main.jpg',
    caption: 'Serene courtyard & poolside relaxation at Travel View Hotels',
  },
  {
    src: '/experience-story.jpg',
    caption: 'Thoughtfully appointed suites with 24/7 uninterrupted power & fiber Wi-Fi',
  },
  {
    src: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80',
    caption: 'Signature Apartment & Executive King Suites',
  },
  {
    src: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
    caption: 'Quiet GRA locations in Damaturu and Gombe',
  },
];

const EDITORIAL_SHOWCASE = [
  {
    title: 'Economy & Pilot',
    subtitle: 'From ₦32,670 / night',
    href: '/branches/damaturu/rooms/economy',
    image:
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Biz Class',
    subtitle: '₦49,720 / night',
    href: '/branches/damaturu/rooms/business-class',
    image:
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Signature Apartment',
    subtitle: '₦95,000 / night',
    href: '/branches/damaturu/rooms/signature',
    image:
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Business & Events',
    subtitle: 'Conferences, NGOs & Banquets',
    href: '#business-events',
    image:
      'https://images.unsplash.com/photo-1431540015161-0bf868a2d407?auto=format&fit=crop&w=1200&q=80',
  },
];

const GALLERY_STRIP = [
  {
    src: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80',
    alt: 'Courtyard & Outdoor Lounge',
  },
  {
    src: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1000&q=80',
    alt: 'Grand Conference & Banquet Hall',
  },
  {
    src: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80',
    alt: 'Restaurant & Executive Dining',
  },
  {
    src: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80',
    alt: 'Executive King Bedroom',
  },
  {
    src: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80',
    alt: 'Signature Suite Living Area',
  },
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
  const stripRef = useRef<HTMLDivElement>(null);

  const [checkIn, setCheckIn] = useState(getDateOffset(0));
  const [checkOut, setCheckOut] = useState(getDateOffset(1));
  const [guests, setGuests] = useState(2);
  const [featureSlide, setFeatureSlide] = useState(0);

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

  const scrollStrip = (dir: 'left' | 'right') => {
    if (!stripRef.current) return;
    stripRef.current.scrollBy({
      left: dir === 'left' ? -380 : 380,
      behavior: 'smooth',
    });
  };

  const displayBranches =
    branches.length > 0
      ? branches
      : [
          {
            id: 'fallback-dmt',
            slug: 'damaturu',
            name: 'Damaturu Branch',
            state: 'Yobe State',
            address: 'Plot 37 NEP/85 GRA Residential Layout, Damaturu, Yobe State',
            phone: '+234 903 338 8912',
            email: settings.contactEmail,
            description:
              'Flagship full-service hotel in Damaturu GRA featuring 8 refined room categories from Economy to Signature Apartment.',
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
            address: 'No. 3 Alkaleri Road, New GRA, Gombe',
            phone: settings.contactPhone,
            email: settings.contactEmail,
            description:
              'Executive hospitality destination in New GRA, Gombe tailored for business travelers, NGOs, and diplomatic guests.',
            heroImage: '/experience-story.jpg',
            galleryImages: [],
            policies: {},
            isActive: true,
            createdAt: '',
          },
        ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1A1F24]">
      <PublicNavbar />

      {/* 1. Full-Bleed Editorial Hero + Clean Reservation Bar */}
      <section className="relative min-h-[520px] sm:min-h-[580px] flex flex-col justify-between bg-[#091E32] text-white overflow-visible">
        <div
          className="absolute inset-0 bg-cover bg-center transition-all duration-700"
          style={{ backgroundImage: `url('${settings.heroImageUrl || '/hero-main.jpg'}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/75" />

        <div className="relative max-w-6xl w-full mx-auto px-4 pt-16 pb-10 sm:pt-24 sm:pb-12 flex-1 flex flex-col justify-between gap-10">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="text-[11px] uppercase tracking-[0.32em] text-white/80 font-medium">
              {settings.heroBadge}
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-normal tracking-wide leading-tight text-white">
              {settings.heroHeadline}
            </h1>
            <p className="text-xs sm:text-base text-white/85 max-w-xl mx-auto leading-relaxed font-light">
              {settings.heroSubheadline}
            </p>
          </div>

          {/* Crisp White Reservation Bar */}
          <form
            onSubmit={handleSearch}
            className="bg-white text-[#1A1F24] rounded-2xl p-4 sm:p-5 shadow-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 relative z-20 border border-black/5"
          >
            <div className="space-y-1 relative" ref={dropdownRef}>
              <label className="text-[10px] uppercase tracking-wider text-slate-500 font-bold flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#166970]" /> Destination Branch
              </label>

              <button
                type="button"
                onClick={() => {
                  setBranchMenuOpen((prev) => !prev);
                  setBranchHint(null);
                }}
                aria-expanded={branchMenuOpen}
                aria-haspopup="listbox"
                className={`w-full min-h-[46px] rounded-xl px-3 text-left text-sm flex items-center justify-between gap-2 transition border bg-slate-50 ${
                  branchAttention
                    ? 'border-red-500 bg-red-50'
                    : branchMenuOpen
                    ? 'border-[#166970] ring-2 ring-[#166970]/20 bg-white'
                    : 'border-slate-200 hover:border-[#166970]'
                }`}
              >
                <span className={`truncate ${selectedBranch ? 'text-[#091E32] font-semibold' : 'text-slate-500'}`}>
                  {selectedBranch ? `${selectedBranch.name} (${selectedBranch.state})` : 'Select a branch...'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#166970] flex-shrink-0 transition-transform ${
                    branchMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {branchHint && <p className="text-[11px] text-red-600 font-semibold pt-0.5">{branchHint}</p>}

              {branchMenuOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden p-1.5 space-y-1"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSlug('');
                      setBranchMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-left text-xs flex items-center justify-between ${
                      !selectedSlug ? 'bg-slate-100 text-[#166970] font-bold' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>All Destinations</span>
                    {!selectedSlug && <Check className="w-3.5 h-3.5 text-[#166970]" />}
                  </button>
                  <div className="h-px bg-slate-100 my-1" />
                  {branchOptions.map((option) => {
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
                        className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition ${
                          isPicked ? 'bg-[#091E32] text-white font-bold' : 'text-[#091E32] hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{option.name}</div>
                          <div className={`text-[10px] truncate ${isPicked ? 'text-white/75' : 'text-slate-500'}`}>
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
              <label className="text-[10px] uppercase tracking-wider text-slate-500 font-bold flex items-center gap-1">
                <Users className="w-3 h-3 text-[#166970]" /> Guests
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full min-h-[46px] rounded-xl bg-slate-50 border border-slate-200 px-3 text-sm font-semibold text-[#091E32] focus:outline-none focus:border-[#166970]"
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
                className="w-full min-h-[46px] rounded-xl bg-[#091E32] text-white font-bold text-xs uppercase tracking-wider hover:bg-[#166970] transition flex items-center justify-center gap-2 shadow-sm"
              >
                <Search className="w-4 h-4" />
                <span>{settings.heroCtaText}</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* 2. Editorial 2x2 Full-Bleed Room & Events Grid */}
      <section className="w-full grid grid-cols-1 md:grid-cols-2">
        {EDITORIAL_SHOWCASE.map((tile) => (
          <Link
            key={tile.title}
            href={tile.href}
            className="group relative h-72 sm:h-96 overflow-hidden block"
          >
            <img
              src={tile.image}
              alt={tile.title}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/15 to-black/45 group-hover:from-black/60 transition" />
            <div className="absolute top-8 left-8 sm:top-10 sm:left-12 text-white">
              <h2 className="font-serif text-2xl sm:text-3xl tracking-wide uppercase font-normal">
                {tile.title}
              </h2>
              <p className="text-xs tracking-[0.18em] uppercase text-white/80 mt-1">
                {tile.subtitle}
              </p>
            </div>
          </Link>
        ))}
      </section>

      {/* 3. Editorial Split Feature ("SPLASH OF LUXURY" style) */}
      <section className="max-w-5xl w-full mx-auto px-4 py-16 sm:py-24 space-y-12">
        <div className="text-center space-y-2">
          <h2 className="font-serif text-3xl sm:text-4xl tracking-[0.08em] uppercase font-normal text-[#091E32]">
            A Stay Above Ordinary
          </h2>
          <div className="text-[11px] uppercase tracking-[0.28em] text-slate-500">
            In Damaturu &amp; Gombe
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-12 items-center">
          <div className="md:col-span-5 space-y-6">
            <p className="text-sm text-slate-600 leading-relaxed">
              Experience quiet elegance in the heart of GRA. Designed for business executives,
              NGO delegations, and discerning travelers, every Travel View property pairs
              uninterrupted 24/7 power and fiber connectivity with warm Northern Nigerian hospitality.
            </p>
            <Link
              href="/branches/damaturu"
              className="inline-block px-7 py-3 border border-[#091E32] text-[#091E32] text-[11px] font-semibold uppercase tracking-[0.22em] hover:bg-[#091E32] hover:text-white transition"
            >
              Know More
            </Link>
          </div>

          <div className="md:col-span-7 space-y-3">
            <div className="relative h-64 sm:h-80 overflow-hidden bg-slate-100">
              <img
                src={FEATURE_SLIDES[featureSlide].src}
                alt={FEATURE_SLIDES[featureSlide].caption}
                className="w-full h-full object-cover transition duration-500"
              />
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() =>
                  setFeatureSlide((p) => (p - 1 + FEATURE_SLIDES.length) % FEATURE_SLIDES.length)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/70 transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setFeatureSlide((p) => (p + 1) % FEATURE_SLIDES.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/70 transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center justify-center gap-2">
              {FEATURE_SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setFeatureSlide(idx)}
                  className={`w-2 h-2 rounded-full transition ${
                    idx === featureSlide ? 'bg-[#091E32]' : 'bg-slate-300'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Horizontal Gallery Strip */}
      <section className="relative w-full pb-16">
        <div
          ref={stripRef}
          className="flex gap-3 overflow-x-auto scroll-smooth px-4 no-scrollbar"
        >
          {GALLERY_STRIP.map((item, idx) => (
            <div
              key={idx}
              className="w-[80vw] sm:w-[42vw] lg:w-[32vw] h-64 sm:h-72 flex-shrink-0 overflow-hidden bg-slate-100"
            >
              <img
                src={item.src}
                alt={item.alt}
                className="w-full h-full object-cover hover:scale-105 transition duration-500"
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          aria-label="Scroll gallery left"
          onClick={() => scrollStrip('left')}
          className="hidden sm:flex absolute left-4 top-1/2 -translate-y-8 w-10 h-10 rounded-full bg-white/90 text-[#091E32] shadow-md items-center justify-center hover:bg-white transition"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Scroll gallery right"
          onClick={() => scrollStrip('right')}
          className="hidden sm:flex absolute right-4 top-1/2 -translate-y-8 w-10 h-10 rounded-full bg-white/90 text-[#091E32] shadow-md items-center justify-center hover:bg-white transition"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </section>

      {/* 5. Live Properties Directory */}
      <section className="bg-[#FAF8F5] border-y border-slate-200/70 py-16">
        <div className="max-w-6xl w-full mx-auto px-4 space-y-10">
          <div className="text-center space-y-2">
            <div className="text-[11px] uppercase tracking-[0.28em] text-[#166970] font-semibold">
              {settings.branchesEyebrow}
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl tracking-wide uppercase font-normal text-[#091E32]">
              {settings.branchesHeading}
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2].map((i) => (
                <div key={i} className="h-72 bg-white border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {displayBranches.map((branch) => (
                <Link
                  key={branch.id}
                  href={`/branches/${branch.slug}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
                  className="group bg-white border border-slate-200 hover:border-[#091E32] transition overflow-hidden flex flex-col"
                >
                  <div className="relative h-64 overflow-hidden bg-slate-100">
                    <img
                      src={branch.heroImage || '/hero-main.jpg'}
                      alt={branch.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
                    />
                    <span className="absolute top-4 left-4 px-3 py-1 bg-white/90 text-[#091E32] text-[10px] font-bold uppercase tracking-[0.2em]">
                      {branch.state}
                    </span>
                  </div>
                  <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <h3 className="font-serif text-2xl text-[#091E32]">{branch.name}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {branch.description || branch.address}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500">{branch.phone}</span>
                      <span className="text-[#091E32] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 group-hover:text-[#166970] transition">
                        Explore Rooms <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Business & Events 3-Card Section */}
      <section id="business-events" className="max-w-6xl w-full mx-auto px-4 py-16 sm:py-20 space-y-10">
        <div className="text-center space-y-2">
          <h2 className="font-serif text-3xl sm:text-4xl tracking-[0.08em] uppercase font-normal text-[#091E32]">
            Business and Events
          </h2>
          <div className="text-[11px] uppercase tracking-[0.28em] text-slate-500">
            Conferences, NGO Summits &amp; Executive Retreats
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: 'Executive boardroom for private meetings & diplomatic briefings',
              img: 'https://images.unsplash.com/photo-1431540015161-0bf868a2d407?auto=format&fit=crop&w=900&q=80',
            },
            {
              title: 'Full-capacity banquet & conference hall for NGOs and state summits',
              img: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=900&q=80',
            },
            {
              title: 'Flexible workshop layouts with catering & high-speed fiber Wi-Fi',
              img: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80',
            },
          ].map((ev, i) => (
            <div key={i} className="relative h-64 overflow-hidden group">
              <img
                src={ev.img}
                alt={ev.title}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white text-xs sm:text-sm font-light leading-relaxed text-center">
                {ev.title}
              </div>
            </div>
          ))}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
