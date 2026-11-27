'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Branch, DEFAULT_SITE_SETTINGS, SiteSettingsConfig } from '@citystar/shared';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Palette,
  Phone,
  Save,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import {
  fetchPublicBranches,
  fetchSiteSettings,
  updateBranch,
  updateSiteSettings,
  uploadBrandAsset,
} from '@/lib/api';

const FIELD_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-surface-card text-sm text-ink-primary placeholder:text-ink-muted/60 focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/20 transition';

const FIELD_XS_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-surface-card text-xs text-ink-primary placeholder:text-ink-muted/60 focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/20 transition';

function readFileAsDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export default function WebsiteBrandCmsPage() {
  const { setSettingsState } = useSiteSettings();
  const [form, setForm] = useState<SiteSettingsConfig>(DEFAULT_SITE_SETTINGS);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [branchForm, setBranchForm] = useState({
    name: '',
    state: '',
    address: '',
    phone: '',
    email: '',
    description: '',
    heroImage: '' as string,
    galleryImages: [] as string[],
  });
  const [newGalleryUrl, setNewGalleryUrl] = useState('');

  const [loading, setLoading] = useState(true);
  const [savingCms, setSavingCms] = useState(false);
  const [savingBranch, setSavingBranch] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'hero' | 'branchHero' | 'branchGallery' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    Promise.all([fetchSiteSettings(), fetchPublicBranches()])
      .then(([cms, branchList]) => {
        setForm(cms);
        setBranches(branchList);
        if (branchList[0]) {
          selectBranch(branchList[0]);
        }
      })
      .catch((err) => {
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Unable to load website settings.',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const selectBranch = (branch: Branch) => {
    setSelectedBranchId(branch.id);
    setBranchForm({
      name: branch.name,
      state: branch.state,
      address: branch.address,
      phone: branch.phone,
      email: branch.email,
      description: branch.description || '',
      heroImage: branch.heroImage || '/hero-main.jpg',
      galleryImages: Array.isArray(branch.galleryImages) ? branch.galleryImages : [],
    });
  };

  const handleBranchImageUpload = async (
    file: File | undefined,
    mode: 'branchHero' | 'branchGallery'
  ) => {
    if (!file || !selectedBranchId) return;
    setUploading(mode);
    setFeedback(null);
    try {
      const dataUri = await readFileAsDataUri(file);
      const uploaded = await uploadBrandAsset({
        fileName: file.name,
        dataUri,
        folder: 'branches',
      });

      const nextHero = mode === 'branchHero' ? uploaded.url : branchForm.heroImage;
      const nextGallery =
        mode === 'branchGallery'
          ? [...branchForm.galleryImages, uploaded.url]
          : branchForm.galleryImages.includes(uploaded.url)
          ? branchForm.galleryImages
          : [uploaded.url, ...branchForm.galleryImages];

      setBranchForm((prev) => ({
        ...prev,
        heroImage: nextHero,
        galleryImages: nextGallery,
      }));

      const updated = await updateBranch(selectedBranchId, {
        heroImage: nextHero || null,
        galleryImages: nextGallery,
      });
      setBranches((prev) => prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)));
      setFeedback({
        type: 'ok',
        text:
          mode === 'branchHero'
            ? `Branch cover photo uploaded and published live for "${updated.name}"!`
            : `Photo added to "${updated.name}" gallery!`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Branch image upload failed.',
      });
    } finally {
      setUploading(null);
    }
  };

  const handleImageUpload = async (
    file: File | undefined,
    target: 'logo' | 'hero'
  ) => {
    if (!file) return;
    setUploading(target);
    setFeedback(null);
    try {
      const dataUri = await readFileAsDataUri(file);
      const uploaded = await uploadBrandAsset({
        fileName: file.name,
        dataUri,
        folder: target === 'logo' ? 'logos' : 'hero',
      });

      const nextForm =
        target === 'logo'
          ? { ...form, logoUrl: uploaded.url }
          : { ...form, heroImageUrl: uploaded.url };

      setForm(nextForm);
      const saved = await updateSiteSettings(nextForm);
      setSettingsState(saved);
      setFeedback({
        type: 'ok',
        text:
          target === 'logo'
            ? 'Website logo uploaded and published live!'
            : 'Hero background image uploaded and published live!',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Image upload failed.',
      });
    } finally {
      setUploading(null);
    }
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCms(true);
    setFeedback(null);
    try {
      const saved = await updateSiteSettings(form);
      setForm(saved);
      setSettingsState(saved);
      setFeedback({
        type: 'ok',
        text: 'All website brand settings, texts, contact details, and location are now LIVE!',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save website settings.',
      });
    } finally {
      setSavingCms(false);
    }
  };

  const handleSaveBranchDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranchId) return;
    setSavingBranch(true);
    setFeedback(null);
    try {
      const updated = await updateBranch(selectedBranchId, {
        name: branchForm.name,
        state: branchForm.state,
        address: branchForm.address,
        phone: branchForm.phone,
        email: branchForm.email,
        description: branchForm.description,
        heroImage: branchForm.heroImage || null,
        galleryImages: branchForm.galleryImages,
      });
      setBranches((prev) => prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)));
      setFeedback({
        type: 'ok',
        text: `Updated images, contact details & location for "${updated.name}".`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update branch details.',
      });
    } finally {
      setSavingBranch(false);
    }
  };

  const updateHighlight = (index: number, field: 'title' | 'description', value: string) => {
    setForm((prev) => {
      const next = [...prev.highlights];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, highlights: next };
    });
  };

  return (
    <DashboardShell
      title="Website & Brand CMS"
      subtitle="Change Logo, Website Name, Homepage Texts, Contact Numbers & Locations Live"
      allowedRoles={['super_admin']}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-muted">
          Changes saved here update the public website, navbar, footer, login page, and dashboards immediately.
        </p>
        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-card border border-surface-border text-xs font-bold text-brand-teal hover:border-brand-teal hover:bg-brand-teal-subtle transition"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Preview Live Website
        </Link>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium border flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-brand-teal-subtle border-brand-teal/30 text-brand-navy'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${feedback.type === 'ok' ? 'text-brand-teal' : 'text-red-600'}`} />
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-ink-muted">
          <Loader2 className="w-4 h-4 animate-spin text-brand-teal" /> Loading live website settings...
        </div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleSaveCms} className="space-y-6">
            {/* 1. Brand Identity & Logo */}
            <section className="bg-surface-card rounded-2xl border border-surface-border p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex items-center gap-2 border-b border-surface-border pb-3">
                <Palette className="w-5 h-5 text-brand-teal" />
                <h2 className="font-bold text-base text-brand-navy">1. Brand Name &amp; Logo</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* Logo Preview & Upload */}
                <div className="md:col-span-4 space-y-3">
                  <label className="block text-[11px] font-bold uppercase text-ink-muted">
                    Website Logo
                  </label>
                  <div className="p-4 rounded-2xl border border-dashed border-surface-border bg-surface-canvas flex flex-col items-center gap-3">
                    {form.logoUrl ? (
                      <img
                        src={form.logoUrl}
                        alt={form.websiteName}
                        className="w-20 h-20 rounded-xl object-contain bg-surface-card border border-surface-border p-1.5 shadow-sm"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-brand-navy text-ink-inverse border border-brand-gold/40 font-serif font-bold text-2xl flex items-center justify-center">
                        {form.monogram || 'TV'}
                      </div>
                    )}

                    <div className="flex flex-wrap justify-center gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-teal text-ink-inverse text-xs font-bold hover:bg-brand-teal-hover transition">
                        {uploading === 'logo' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{uploading === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          onChange={(e) => handleImageUpload(e.target.files?.[0], 'logo')}
                        />
                      </label>

                      {form.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, logoUrl: null }))}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Brand Text Fields */}
                <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-ink-muted">
                      Website / Hotel Name
                    </label>
                    <input
                      type="text"
                      required
                      value={form.websiteName}
                      onChange={(e) => setForm({ ...form, websiteName: e.target.value })}
                      className={`${FIELD_CLASS} font-semibold`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-ink-muted">
                      Header Tagline / Subtitle
                    </label>
                    <input
                      type="text"
                      required
                      value={form.tagline}
                      onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                      className={FIELD_CLASS}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-ink-muted">
                      Fallback Monogram (1–4 Letters)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      value={form.monogram}
                      onChange={(e) => setForm({ ...form, monogram: e.target.value.toUpperCase() })}
                      className={`${FIELD_CLASS} font-bold uppercase`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-ink-muted">
                      Logo Image URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.logoUrl || ''}
                      onChange={(e) => setForm({ ...form, logoUrl: e.target.value || null })}
                      placeholder="https://... or upload on the left"
                      className={FIELD_XS_CLASS}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Homepage Hero & Section Texts */}
            <section className="bg-surface-card rounded-2xl border border-surface-border p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-surface-border pb-3">
                <Type className="w-5 h-5 text-brand-teal" />
                <h2 className="font-bold text-base text-brand-navy">2. Homepage Texts &amp; Hero Banner</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Top Hero Badge Text
                  </label>
                  <input
                    type="text"
                    required
                    value={form.heroBadge}
                    onChange={(e) => setForm({ ...form, heroBadge: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Search Button Label
                  </label>
                  <input
                    type="text"
                    required
                    value={form.heroCtaText}
                    onChange={(e) => setForm({ ...form, heroCtaText: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Main Hero Headline
                  </label>
                  <input
                    type="text"
                    required
                    value={form.heroHeadline}
                    onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
                    className={`${FIELD_CLASS} font-semibold`}
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Hero Subheadline Description
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.heroSubheadline}
                    onChange={(e) => setForm({ ...form, heroSubheadline: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Branches Section Label
                  </label>
                  <input
                    type="text"
                    required
                    value={form.branchesEyebrow}
                    onChange={(e) => setForm({ ...form, branchesEyebrow: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Branches Section Heading
                  </label>
                  <input
                    type="text"
                    required
                    value={form.branchesHeading}
                    onChange={(e) => setForm({ ...form, branchesHeading: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-brand-teal" /> Hero Background Image
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      required
                      value={form.heroImageUrl}
                      onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
                      className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-xl border border-surface-border bg-surface-card text-xs text-ink-primary focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/20 transition"
                    />
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-teal-subtle border border-brand-teal/30 text-xs font-bold text-brand-teal hover:bg-brand-teal hover:text-ink-inverse transition">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploading === 'hero' ? 'Uploading...' : 'Upload Hero Photo'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], 'hero')}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* 4 Feature Highlights */}
              <div className="pt-3 border-t border-surface-border space-y-3">
                <div className="text-[11px] font-bold uppercase text-ink-muted">
                  Homepage Feature Highlights (4 Cards)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {form.highlights.map((card, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl border border-surface-border bg-surface-canvas space-y-2">
                      <input
                        type="text"
                        required
                        value={card.title}
                        onChange={(e) => updateHighlight(idx, 'title', e.target.value)}
                        placeholder={`Highlight #${idx + 1} Title`}
                        className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-card text-xs font-bold text-ink-primary focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/20"
                      />
                      <input
                        type="text"
                        required
                        value={card.description}
                        onChange={(e) => updateHighlight(idx, 'description', e.target.value)}
                        placeholder={`Highlight #${idx + 1} Description`}
                        className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-card text-xs text-ink-primary focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/20"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 3. Corporate Contact Details, Location & Footer */}
            <section className="bg-surface-card rounded-2xl border border-surface-border p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-surface-border pb-3">
                <Phone className="w-5 h-5 text-brand-teal" />
                <h2 className="font-bold text-base text-brand-navy">
                  3. Contact Numbers, HQ Location &amp; Footer Copy
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Main Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    WhatsApp Concierge Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.whatsappNumber}
                    onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Official Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-brand-teal" /> Corporate HQ Location / Address
                  </label>
                  <input
                    type="text"
                    required
                    value={form.hqLocation}
                    onChange={(e) => setForm({ ...form, hqLocation: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Footer About Description
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.footerAbout}
                    onChange={(e) => setForm({ ...form, footerAbout: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Footer Copyright Text
                  </label>
                  <input
                    type="text"
                    required
                    value={form.copyrightText}
                    onChange={(e) => setForm({ ...form, copyrightText: e.target.value })}
                    className={FIELD_CLASS}
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingCms}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-navy text-ink-inverse text-xs font-bold uppercase tracking-wider hover:bg-brand-navy-hover disabled:opacity-50 transition shadow-sm"
                >
                  {savingCms ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{savingCms ? 'Publishing...' : 'Save & Publish Website Changes'}</span>
                </button>
              </div>
            </section>
          </form>

          {/* 4. Per-Branch Contact Details & Location Editor */}
          <form
            onSubmit={handleSaveBranchDetails}
            className="bg-surface-card rounded-2xl border border-surface-border p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-border pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-brand-teal" />
                <h2 className="font-bold text-base text-brand-navy">
                  4. Edit Individual Branch Images, Phone, Email &amp; Location
                </h2>
              </div>

              <select
                value={selectedBranchId}
                onChange={(e) => {
                  const found = branches.find((b) => b.id === e.target.value);
                  if (found) selectBranch(found);
                }}
                className="px-3.5 py-2 rounded-xl border border-surface-border text-xs font-bold bg-surface-card text-ink-primary focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/20"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.state})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-ink-muted">Branch Name</label>
                <input
                  type="text"
                  required
                  value={branchForm.name}
                  onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                  className={FIELD_CLASS}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-ink-muted">State / City</label>
                <input
                  type="text"
                  required
                  value={branchForm.state}
                  onChange={(e) => setBranchForm({ ...branchForm, state: e.target.value })}
                  className={FIELD_CLASS}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-ink-muted">Branch Phone</label>
                <input
                  type="tel"
                  required
                  value={branchForm.phone}
                  onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
                  className={FIELD_CLASS}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-ink-muted">Branch Email</label>
                <input
                  type="email"
                  required
                  value={branchForm.email}
                  onChange={(e) => setBranchForm({ ...branchForm, email: e.target.value })}
                  className={FIELD_CLASS}
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-bold uppercase text-ink-muted">
                  Full Branch Location / Street Address
                </label>
                <input
                  type="text"
                  required
                  value={branchForm.address}
                  onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
                  className={FIELD_CLASS}
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-bold uppercase text-ink-muted">
                  Branch Public Description
                </label>
                <textarea
                  rows={2}
                  value={branchForm.description}
                  onChange={(e) => setBranchForm({ ...branchForm, description: e.target.value })}
                  className={FIELD_CLASS}
                />
              </div>

              {/* Branch Cover / Hero Image */}
              <div className="sm:col-span-2 pt-3 border-t border-surface-border space-y-3">
                <label className="text-[11px] font-bold uppercase text-ink-muted flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-brand-teal" /> Branch Cover / Hero Image
                </label>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-4">
                    <div
                      className="h-32 w-full rounded-xl bg-cover bg-center border border-surface-border bg-surface-canvas"
                      style={{
                        backgroundImage: `url('${branchForm.heroImage || '/hero-main.jpg'}')`,
                      }}
                    />
                  </div>
                  <div className="md:col-span-8 space-y-2.5">
                    <input
                      type="text"
                      value={branchForm.heroImage}
                      onChange={(e) => setBranchForm({ ...branchForm, heroImage: e.target.value })}
                      placeholder="https://... or /hero-main.jpg"
                      className={FIELD_XS_CLASS}
                    />
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-teal text-ink-inverse text-xs font-bold hover:bg-brand-teal-hover transition">
                      {uploading === 'branchHero' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {uploading === 'branchHero' ? 'Uploading...' : 'Upload Branch Cover Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleBranchImageUpload(e.target.files?.[0], 'branchHero')}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Branch Photo Gallery */}
              <div className="sm:col-span-2 pt-3 border-t border-surface-border space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-bold uppercase text-ink-muted">
                    Branch Photo Gallery ({branchForm.galleryImages.length} photos)
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-teal-subtle border border-brand-teal/30 text-xs font-bold text-brand-teal hover:bg-brand-teal hover:text-ink-inverse transition">
                    {uploading === 'branchGallery' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploading === 'branchGallery' ? 'Uploading...' : '+ Upload Gallery Photo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleBranchImageUpload(e.target.files?.[0], 'branchGallery')}
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newGalleryUrl}
                    onChange={(e) => setNewGalleryUrl(e.target.value)}
                    placeholder="Or paste an image URL to add to gallery..."
                    className="flex-1 px-3 py-2 rounded-xl border border-surface-border bg-surface-card text-xs text-ink-primary focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = newGalleryUrl.trim();
                      if (!clean) return;
                      setBranchForm((prev) => ({
                        ...prev,
                        galleryImages: [...prev.galleryImages, clean],
                      }));
                      setNewGalleryUrl('');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-hover text-ink-inverse text-xs font-bold transition"
                  >
                    Add URL
                  </button>
                </div>

                {branchForm.galleryImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {branchForm.galleryImages.map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl.slice(0, 32)}-${idx}`}
                        className="rounded-xl overflow-hidden border border-surface-border bg-surface-canvas flex flex-col"
                      >
                        <div
                          className="h-24 bg-cover bg-center"
                          style={{ backgroundImage: `url('${imgUrl}')` }}
                        />
                        <div className="p-1.5 flex items-center justify-between gap-1 bg-surface-card">
                          <button
                            type="button"
                            onClick={() =>
                              setBranchForm((prev) => ({ ...prev, heroImage: imgUrl }))
                            }
                            className="text-[10px] font-bold text-brand-teal hover:underline"
                          >
                            Set Cover
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setBranchForm((prev) => ({
                                ...prev,
                                galleryImages: prev.galleryImages.filter((_, i) => i !== idx),
                              }))
                            }
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            title="Remove Photo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingBranch || !selectedBranchId}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-hover text-ink-inverse text-xs font-bold disabled:opacity-50 transition shadow-sm"
            >
              {savingBranch ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{savingBranch ? 'Saving Branch...' : 'Save Branch Images, Contact & Location'}</span>
            </button>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
