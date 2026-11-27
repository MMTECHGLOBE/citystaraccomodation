import { prisma } from '../config/prisma';

/**
 * Releases expired 10-minute PENDING_PAYMENT holds so category inventory is immediately
 * available to other guests if Paystack checkout is abandoned.
 */
export async function expireStaleBookingHolds(): Promise<number> {
  const result = await prisma.booking.updateMany({
    where: {
      bookingStatus: 'PENDING_PAYMENT',
      holdExpiresAt: { lte: new Date() },
    },
    data: {
      bookingStatus: 'EXPIRED',
      paymentStatus: 'FAILED',
    },
  });

  if (result.count > 0) {
    console.log(`[HoldExpiryWorker] Expired ${result.count} unpaid reservation hold(s).`);
  }
  return result.count;
}

export function startBookingHoldExpiryWorker(intervalMs = 60_000): NodeJS.Timeout {
  const run = () => {
    expireStaleBookingHolds().catch((err) => {
      console.error('[HoldExpiryWorker] Error expiring holds:', err);
    });
  };

  // Run once shortly after startup, then periodically
  const initial = setTimeout(run, 5_000);
  initial.unref();

  const timer = setInterval(run, intervalMs);
  timer.unref();
  return timer;
}
