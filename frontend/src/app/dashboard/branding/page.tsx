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
  });

  const [loading, setLoading] = useState(true);
  const [savingCms, setSavingCms] = useState(false);
  const [savingBranch, setSavingBranch] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'hero' | null>(null);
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
    });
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
      });
      setBranches((prev) => prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)));
      setFeedback({
        type: 'ok',
        text: `Updated contact details & location for "${updated.name}".`,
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
        <p className="text-xs text-brand-muted">
          Changes saved here update the public website, navbar, footer, login page, and dashboards immediately.
        </p>
        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-brand-forest hover:border-brand-forest"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Preview Live Website
        </Link>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium border flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-brand-muted">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading live website settings...
        </div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleSaveCms} className="space-y-6">
            {/* 1. Brand Identity & Logo */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Palette className="w-5 h-5 text-brand-forest" />
                <h2 className="font-bold text-base text-brand-ink">1. Brand Name &amp; Logo</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* Logo Preview & Upload */}
                <div className="md:col-span-4 space-y-3">
                  <label className="block text-[11px] font-bold uppercase text-slate-500">
                    Website Logo
                  </label>
                  <div className="p-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center gap-3">
                    {form.logoUrl ? (
                      <img
                        src={form.logoUrl}
                        alt={form.websiteName}
                        className="w-20 h-20 rounded-xl object-contain bg-white border border-slate-200 p-1 shadow-sm"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-brand-forest text-brand-gold font-serif font-bold text-2xl flex items-center justify-center">
                        {form.monogram || 'TV'}
                      </div>
                    )}

                    <div className="flex flex-wrap justify-center gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-forest text-white text-xs font-bold hover:bg-brand-forest-dark">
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
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100"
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
                    <label className="text-[11px] font-bold uppercase text-slate-500">
                      Website / Hotel Name
                    </label>
                    <input
                      type="text"
                      required
                      value={form.websiteName}
                      onChange={(e) => setForm({ ...form, websiteName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-slate-500">
                      Header Tagline / Subtitle
                    </label>
                    <input
                      type="text"
                      required
                      value={form.tagline}
                      onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-slate-500">
                      Fallback Monogram (1–4 Letters)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      value={form.monogram}
                      onChange={(e) => setForm({ ...form, monogram: e.target.value.toUpperCase() })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold uppercase"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-slate-500">
                      Logo Image URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.logoUrl || ''}
                      onChange={(e) => setForm({ ...form, logoUrl: e.target.value || null })}
                      placeholder="https://... or upload on the left"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Homepage Hero & Section Texts */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Type className="w-5 h-5 text-brand-forest" />
                <h2 className="font-bold text-base text-brand-ink">2. Homepage Texts &amp; Hero Banner</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    Top Hero Badge Text
                  </label>
                  <input
                    type="text"
                    required
                    value={form.heroBadge}
                    onChange={(e) => setForm({ ...form, heroBadge: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    Search Button Label
                  </label>
                  <input
                    type="text"
                    required
                    value={form.heroCtaText}
                    onChange={(e) => setForm({ ...form, heroCtaText: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    Main Hero Headline
                  </label>
                  <input
                    type="text"
                    required
                    value={form.heroHeadline}
                    onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    Hero Subheadline Description
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.heroSubheadline}
                    onChange={(e) => setForm({ ...form, heroSubheadline: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    Branches Section Label
                  </label>
                  <input
                    type="text"
                    required
                    value={form.branchesEyebrow}
                    onChange={(e) => setForm({ ...form, branchesEyebrow: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    Branches Section Heading
                  </label>
                  <input
                    type="text"
                    required
                    value={form.branchesHeading}
                    onChange={(e) => setForm({ ...form, branchesHeading: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" /> Hero Background Image
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      required
                      value={form.heroImageUrl}
                      onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
                      className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                    />
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-brand-ink hover:bg-slate-200">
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
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="text-[11px] font-bold uppercase text-slate-500">
                  Homepage Feature Highlights (4 Cards)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {form.highlights.map((card, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                      <input
                        type="text"
                        required
                        value={card.title}
                        onChange={(e) => updateHighlight(idx, 'title', e.target.value)}
                        placeholder={`Highlight #${idx + 1} Title`}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold"
                      />
                      <input
                        type="text"
                        required
                        value={card.description}
                        onChange={(e) => updateHighlight(idx, 'description', e.target.value)}
                        placeholder={`Highlight #${idx + 1} Description`}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 3. Corporate Contact Details, Location & Footer */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Phone className="w-5 h-5 text-brand-forest" />
                <h2 className="font-bold text-base text-brand-ink">
                  3. Contact Numbers, HQ Location &amp; Footer Copy
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    Main Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    WhatsApp Concierge Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.whatsappNumber}
                    onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    Official Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> Corporate HQ Location / Address
                  </label>
                  <input
                    type="text"
                    required
                    value={form.hqLocation}
                    onChange={(e) => setForm({ ...form, hqLocation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    Footer About Description
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.footerAbout}
                    onChange={(e) => setForm({ ...form, footerAbout: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500">
                    Footer Copyright Text
                  </label>
                  <input
                    type="text"
                    required
                    value={form.copyrightText}
                    onChange={(e) => setForm({ ...form, copyrightText: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingCms}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-forest text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-forest-dark disabled:opacity-50"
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
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-brand-forest" />
                <h2 className="font-bold text-base text-brand-ink">
                  4. Edit Individual Branch Phone, Email &amp; Location
                </h2>
              </div>

              <select
                value={selectedBranchId}
                onChange={(e) => {
                  const found = branches.find((b) => b.id === e.target.value);
                  if (found) selectBranch(found);
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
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
                <label className="text-[11px] font-bold uppercase text-slate-500">Branch Name</label>
                <input
                  type="text"
                  required
                  value={branchForm.name}
                  onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500">State / City</label>
                <input
                  type="text"
                  required
                  value={branchForm.state}
                  onChange={(e) => setBranchForm({ ...branchForm, state: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500">Branch Phone</label>
                <input
                  type="tel"
                  required
                  value={branchForm.phone}
                  onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500">Branch Email</label>
                <input
                  type="email"
                  required
                  value={branchForm.email}
                  onChange={(e) => setBranchForm({ ...branchForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500">
                  Full Branch Location / Street Address
                </label>
                <input
                  type="text"
                  required
                  value={branchForm.address}
                  onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500">
                  Branch Public Description
                </label>
                <textarea
                  rows={2}
                  value={branchForm.description}
                  onChange={(e) => setBranchForm({ ...branchForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingBranch || !selectedBranchId}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-ink text-white text-xs font-bold hover:opacity-90 disabled:opacity-50"
            >
              {savingBranch ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{savingBranch ? 'Saving Branch...' : 'Save Branch Contact & Location'}</span>
            </button>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
