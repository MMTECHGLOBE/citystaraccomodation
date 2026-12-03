import { Router, Request, Response, NextFunction } from 'express';
import {
  normalizeSiteSettings,
  updateSiteSettingsSchema,
  uploadBrandAssetSchema,
} from '@citystar/shared';
import { prisma } from '../config/prisma';
import { supabaseAdmin } from '../config/supabase';
import {
  authenticateJwt,
  attachStaffProfile,
  requireRole,
  requireStaff,
} from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validate.middleware';
import { successResponse } from '../utils/api-response';
import { BadRequestError } from '../utils/errors';

export const settingsRouter = Router();

const WEBSITE_CMS_KEY = 'travelview_website_cms';

function mergeSettings(raw: unknown) {
  return normalizeSiteSettings(raw);
}

/**
 * GET /api/settings
 * Public endpoint returning live website name, logo, hero copy, contact details, and location.
 */
settingsRouter.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const row = await prisma.siteSetting.findUnique({
      where: { key: WEBSITE_CMS_KEY },
    });

    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.json(successResponse(mergeSettings(row?.value)));
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/settings
 * Super Admin ONLY: Updates any website name, logo URL, copy, phone, email, or location live.
 */
settingsRouter.put(
  '/',
  authenticateJwt,
  attachStaffProfile,
  requireStaff,
  requireRole('super_admin'),
  validateRequest({ body: updateSiteSettingsSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = await prisma.siteSetting.findUnique({
        where: { key: WEBSITE_CMS_KEY },
      });

      const existingObj =
        existing?.value && typeof existing.value === 'object'
          ? (existing.value as Record<string, unknown>)
          : {};

      const merged = mergeSettings({
        ...existingObj,
        ...req.body,
        ...(req.body.stayFeature && existingObj.stayFeature && typeof existingObj.stayFeature === 'object'
          ? {
              stayFeature: {
                ...(existingObj.stayFeature as Record<string, unknown>),
                ...req.body.stayFeature,
              },
            }
          : {}),
        ...(req.body.businessEvents &&
        existingObj.businessEvents &&
        typeof existingObj.businessEvents === 'object'
          ? {
              businessEvents: {
                ...(existingObj.businessEvents as Record<string, unknown>),
                ...req.body.businessEvents,
              },
            }
          : {}),
      });

      const saved = await prisma.siteSetting.upsert({
        where: { key: WEBSITE_CMS_KEY },
        update: {
          value: merged as unknown as object,
          updatedBy: req.staff?.id ?? null,
        },
        create: {
          key: WEBSITE_CMS_KEY,
          value: merged as unknown as object,
          updatedBy: req.staff?.id ?? null,
        },
      });

      res.json(successResponse(mergeSettings(saved.value)));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/settings/upload-asset
 * Super Admin ONLY: Uploads logo or hero image to Supabase Storage (public bucket `branding`)
 * with resilient inline data-URI fallback if Storage bucket is unavailable.
 */
settingsRouter.post(
  '/upload-asset',
  authenticateJwt,
  attachStaffProfile,
  requireStaff,
  requireRole('super_admin'),
  validateRequest({ body: uploadBrandAssetSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { fileName, dataUri, folder } = req.body as {
        fileName: string;
        dataUri: string;
        folder: 'logos' | 'hero' | 'branches' | 'showroom' | 'events' | 'editorial';
      };

      const matches = dataUri.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!matches) {
        throw new BadRequestError('Invalid image payload format.');
      }

      const contentType = matches[1];
      const base64Data = matches[2];
      const buffer = Buffer.from(base64Data, 'base64');

      if (buffer.length > 8 * 1024 * 1024) {
        throw new BadRequestError('Image file must be 8MB or smaller.');
      }

      const safeExt = contentType.split('/')[1]?.replace('jpeg', 'jpg').replace('svg+xml', 'svg') || 'png';
      const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.[^.]+$/, '');
      const objectPath = `${folder}/${Date.now()}-${safeName}.${safeExt}`;

      // Try uploading to Supabase Storage public `branding` bucket
      if (supabaseAdmin) {
        try {
          await supabaseAdmin.storage.createBucket('branding', { public: true }).catch(() => {});
          const { error: uploadErr } = await supabaseAdmin.storage
            .from('branding')
            .upload(objectPath, buffer, {
              contentType,
              upsert: true,
            });

          if (!uploadErr) {
            const { data: pubData } = supabaseAdmin.storage
              .from('branding')
              .getPublicUrl(objectPath);
            if (pubData?.publicUrl) {
              return res.status(201).json(
                successResponse({
                  url: pubData.publicUrl,
                  storage: 'supabase',
                })
              );
            }
          }
        } catch (storageErr) {
          console.warn('[Settings:Upload] Supabase Storage fallback to inline data URI:', storageErr);
        }
      }

      // Resilient fallback: return data URI directly so logo updates always succeed immediately
      res.status(201).json(
        successResponse({
          url: dataUri,
          storage: 'inline',
        })
      );
    } catch (err) {
      next(err);
    }
  }
);
