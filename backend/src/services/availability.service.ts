import crypto from 'crypto';
import { Prisma, RoomStatus } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface CategoryAvailabilityResult {
  categoryId: string;
  branchId: string;
  totalOperationalRooms: number;
  maxBookedInRange: number;
  availableCount: number;
  isAvailable: boolean;
  dailyBreakdown: Array<{
    date: string;
    totalOperational: number;
    booked: number;
    available: number;
  }>;
}

function toUtcDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayUtcString(): string {
  return formatDateUtc(new Date());
}

/**
 * Enumerates every night date string in [checkIn, checkOut).
 */
export function enumerateStayNights(checkIn: string, checkOut: string): string[] {
  const start = toUtcDate(checkIn);
  const end = toUtcDate(checkOut);
  const nights: string[] = [];
  const cursor = new Date(start.getTime());

  while (cursor < end) {
    nights.push(formatDateUtc(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return nights;
}

/**
 * Acquires a PostgreSQL transaction-scoped advisory lock on `(branchId, categoryId)`
 * so simultaneous checkouts for the last room in a category serialize cleanly.
 */
export async function acquireCategoryAdvisoryLock(
  tx: Prisma.TransactionClient,
  branchId: string,
  categoryId: string
): Promise<void> {
  const lockKey = `${branchId}:${categoryId}`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
}

/**
 * Computes exact night-by-night category availability inside a Prisma client or transaction.
 *
 * Rules:
 * 1. Exclude rooms with status = MAINTENANCE.
 * 2. For same-day check-in (night == CURRENT_DATE), also exclude rooms currently DIRTY.
 * 3. Count active bookings overlapping each night:
 *    - booking_status IN ('CONFIRMED', 'CHECKED_IN')
 *    - OR (booking_status = 'PENDING_PAYMENT' AND hold_expires_at > NOW())
 * 4. If available inventory hits 0 on ANY night in the stay range, availableCount = 0.
 */
export async function calculateCategoryAvailability(
  db: Prisma.TransactionClient | typeof prisma,
  params: {
    branchId: string;
    categoryId: string;
    checkIn: string;
    checkOut: string;
    excludeBookingId?: string;
  }
): Promise<CategoryAvailabilityResult> {
  const { branchId, categoryId, checkIn, checkOut, excludeBookingId } = params;
  const nights = enumerateStayNights(checkIn, checkOut);
  const checkInDate = toUtcDate(checkIn);
  const checkOutDate = toUtcDate(checkOut);
  const todayStr = getTodayUtcString();
  const now = new Date();

  const [rooms, overlappingBookings] = await Promise.all([
    db.room.findMany({
      where: {
        branchId,
        categoryId,
        status: { not: RoomStatus.MAINTENANCE },
      },
      select: { id: true, status: true },
    }),
    db.booking.findMany({
      where: {
        branchId,
        categoryId,
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
        checkInDate: { lt: checkOutDate },
        checkOutDate: { gt: checkInDate },
        OR: [
          { bookingStatus: { in: ['CONFIRMED', 'CHECKED_IN'] } },
          {
            bookingStatus: 'PENDING_PAYMENT',
            holdExpiresAt: { gt: now },
          },
        ],
      },
      select: {
        checkInDate: true,
        checkOutDate: true,
      },
    }),
  ]);

  const totalNonMaintenance = rooms.length;
  const totalCleanOrOccupiedToday = rooms.filter((r) => r.status !== RoomStatus.DIRTY).length;

  let minAvailable = Number.POSITIVE_INFINITY;
  let maxBooked = 0;

  const dailyBreakdown = nights.map((nightStr) => {
    const nightDate = toUtcDate(nightStr);
    const operationalForNight =
      nightStr === todayStr ? totalCleanOrOccupiedToday : totalNonMaintenance;

    const bookedForNight = overlappingBookings.filter(
      (b) => b.checkInDate <= nightDate && b.checkOutDate > nightDate
    ).length;

    const availableForNight = Math.max(0, operationalForNight - bookedForNight);
    if (availableForNight < minAvailable) minAvailable = availableForNight;
    if (bookedForNight > maxBooked) maxBooked = bookedForNight;

    return {
      date: nightStr,
      totalOperational: operationalForNight,
      booked: bookedForNight,
      available: availableForNight,
    };
  });

  const finalAvailable = nights.length === 0 ? 0 : Math.max(0, minAvailable);

  return {
    categoryId,
    branchId,
    totalOperationalRooms: totalNonMaintenance,
    maxBookedInRange: maxBooked,
    availableCount: finalAvailable,
    isAvailable: finalAvailable > 0,
    dailyBreakdown,
  };
}

/**
 * Generates a unique human-readable booking reference scoped by branch prefix (e.g., DMT-2026-8492).
 */
export function generateBookingRef(branchSlug: string): string {
  const prefixMap: Record<string, string> = {
    damaturu: 'DMT',
    gombe: 'GMB',
    abuja: 'ABJ',
    maiduguri: 'MDG',
  };
  const prefix =
    prefixMap[branchSlug.toLowerCase()] ||
    branchSlug.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() ||
    'TVH';
  const year = new Date().getUTCFullYear();
  const digits = crypto.randomInt(100000, 999999);
  return `${prefix}-${year}-${digits}`;
}
