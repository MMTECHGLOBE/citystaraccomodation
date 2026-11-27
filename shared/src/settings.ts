import { z } from 'zod';

// =============================================================================
// WEBSITE & BRAND CMS TYPES + ZOD VALIDATION (SUPER ADMIN LIVE EDITOR)
// =============================================================================

export interface HighlightCardConfig {
  title: string;
  description: string;
}

export interface SiteSettingsConfig {
  websiteName: string;
  tagline: string;
  monogram: string;
  logoUrl: string | null;
  heroBadge: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroImageUrl: string;
  heroCtaText: string;
  branchesEyebrow: string;
  branchesHeading: string;
  highlights: HighlightCardConfig[];
  hqLocation: string;
  contactPhone: string;
  whatsappNumber: string;
  contactEmail: string;
  footerAbout: string;
  copyrightText: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsConfig = {
  websiteName: 'Travel View Hotel',
  tagline: 'Multi-Branch Hospitality',
  monogram: 'TV',
  logoUrl: null,
  heroBadge: 'Damaturu • Gombe • Expanding Nationwide',
  heroHeadline: 'Luxury Hospitality, Built for Effortless Stays.',
  heroSubheadline:
    'Select your destination branch and dates to view live room category availability with instant online confirmation or pay-at-hotel flexibility.',
  heroImageUrl: '/hero-main.jpg',
  heroCtaText: 'Check Availability',
  branchesEyebrow: 'Our Locations',
  branchesHeading: 'Explore Travel View Hotel Properties',
  highlights: [
    {
      title: '24/7 Armed Security',
      description: 'Controlled perimeter access at every branch.',
    },
    {
      title: 'Uninterrupted Power',
      description: 'Grid, solar & backup standby generators.',
    },
    {
      title: 'High-Speed Fiber Wi-Fi',
      description: 'Work-ready connectivity across all suites.',
    },
    {
      title: 'Guaranteed Clean Rooms',
      description: 'Real-time housekeeping verification before check-in.',
    },
  ],
  hqLocation: 'Abuja, Federal Capital Territory, Nigeria',
  contactPhone: '+234 906 868 6675',
  whatsappNumber: '+234 906 868 6675',
  contactEmail: 'reservations@travelviewhotel.com',
  footerAbout:
    'Multi-branch luxury hospitality group serving Yobe, Gombe, and Abuja Corporate HQ with world-class comfort, uninterrupted power, and real-time online reservations.',
  copyrightText: 'Travel View Hotel Group. All rights reserved.',
};

export const highlightCardSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().min(1).max(250),
});

export const siteSettingsSchema = z.object({
  websiteName: z.string().min(2).max(120),
  tagline: z.string().min(1).max(120),
  monogram: z.string().min(1).max(4),
  logoUrl: z.string().nullable().optional(),
  heroBadge: z.string().min(1).max(160),
  heroHeadline: z.string().min(3).max(200),
  heroSubheadline: z.string().min(3).max(600),
  heroImageUrl: z.string().min(1),
  heroCtaText: z.string().min(2).max(60),
  branchesEyebrow: z.string().min(1).max(80),
  branchesHeading: z.string().min(2).max(160),
  highlights: z.array(highlightCardSchema).min(1).max(8),
  hqLocation: z.string().min(2).max(250),
  contactPhone: z.string().min(5).max(50),
  whatsappNumber: z.string().min(5).max(50),
  contactEmail: z.string().email().max(150),
  footerAbout: z.string().min(5).max(600),
  copyrightText: z.string().min(2).max(200),
});

export const updateSiteSettingsSchema = siteSettingsSchema.partial();

export const uploadBrandAssetSchema = z.object({
  fileName: z.string().min(1).max(200),
  dataUri: z
    .string()
    .regex(/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/, 'Only PNG, JPG, WEBP, or SVG images are allowed'),
  folder: z.enum(['logos', 'hero', 'branches']).default('logos'),
});

export type UpdateSiteSettingsInput = z.infer<typeof updateSiteSettingsSchema>;
export type UploadBrandAssetInput = z.infer<typeof uploadBrandAssetSchema>;
