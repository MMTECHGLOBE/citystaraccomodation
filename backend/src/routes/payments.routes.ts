import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import {
  verifyPaystackTransaction,
  verifyPaystackWebhookSignature,
} from '../services/paystack.service';
import { notificationService } from '../services/notifications';
import { successResponse } from '../utils/api-response';
import { BadRequestError, NotFoundError, UnauthorizedError } from '../utils/errors';

export const paymentsRouter = Router();
export const webhooksRouter = Router();

/**
 * Idempotently finalizes a paid Paystack booking and triggers Email + SMS + WhatsApp receipts.
 */
async function confirmPaidBookingByReference(reference: string): Promise<{
  bookingRef: string;
  bookingStatus: string;
  paymentStatus: string;
  alreadyConfirmed: boolean;
}> {
  const payment = await prisma.payment.findUnique({
    where: { reference },
    include: {
      booking: {
        include: {
          branch: true,
          category: true,
        },
      },
    },
  });

  if (!payment) {
    throw new NotFoundError(`Payment reference "${reference}" not found.`);
  }

  if (payment.status === 'SUCCESS' && payment.booking.bookingStatus === 'CONFIRMED') {
    return {
      bookingRef: payment.booking.bookingRef,
      bookingStatus: payment.booking.bookingStatus,
      paymentStatus: payment.booking.paymentStatus,
      alreadyConfirmed: true,
    };
  }

  const updatedBooking = await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: 'SUCCESS',
        verifiedAt: new Date(),
      },
    });

    return tx.booking.update({
      where: { id: payment.bookingId },
      data: {
        paymentStatus: 'PAID',
        bookingStatus: 'CONFIRMED',
        holdExpiresAt: null,
      },
    });
  });

  notificationService
    .sendBookingConfirmation({
      bookingRef: payment.booking.bookingRef,
      branchName: payment.booking.branch.name,
      branchAddress: payment.booking.branch.address,
      branchPhone: payment.booking.branch.phone,
      categoryName: payment.booking.category.name,
      guestName: payment.booking.guestName,
      guestEmail: payment.booking.guestEmail,
      guestPhone: payment.booking.guestPhone,
      whatsappNumber: payment.booking.whatsappNumber,
      checkInDate: payment.booking.checkInDate.toISOString().slice(0, 10),
      checkOutDate: payment.booking.checkOutDate.toISOString().slice(0, 10),
      nights: payment.booking.nights,
      totalAmount: Number(payment.booking.totalAmount),
      paymentMethod: 'PAYSTACK',
      paymentStatus: 'PAID',
    })
    .catch((err) => console.warn('[Notifications] Post-payment receipt error:', err));

  return {
    bookingRef: updatedBooking.bookingRef,
    bookingStatus: updatedBooking.bookingStatus,
    paymentStatus: updatedBooking.paymentStatus,
    alreadyConfirmed: false,
  };
}

/**
 * GET /api/payments/paystack/verify/:reference
 * Server-side Paystack verification triggered after frontend redirect/inline callback.
 */
paymentsRouter.get(
  '/paystack/verify/:reference',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { reference } = req.params;
      if (!reference) {
        throw new BadRequestError('Paystack payment reference is required.');
      }

      const verifyResult = await verifyPaystackTransaction(reference);
      if (!verifyResult.verified) {
        await prisma.payment.updateMany({
          where: { reference, status: 'PENDING' },
          data: { status: 'FAILED' },
        });
        throw new BadRequestError(
          `Paystack payment was not successful (${verifyResult.status}).`,
          'PAYMENT_VERIFICATION_FAILED'
        );
      }

      const confirmation = await confirmPaidBookingByReference(reference);
      res.json(successResponse({ ...confirmation, reference }));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/webhooks/paystack
 * Verifies HMAC SHA-512 `x-paystack-signature` header before confirming bookings.
 */
webhooksRouter.post('/paystack', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const signature = req.headers['x-paystack-signature'] as string | undefined;
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;

    if (!rawBody || !verifyPaystackWebhookSignature(rawBody, signature)) {
      throw new UnauthorizedError('Invalid Paystack webhook signature.', 'INVALID_WEBHOOK_SIGNATURE');
    }

    const event = req.body as { event?: string; data?: { reference?: string } };
    if (event.event === 'charge.success' && event.data?.reference) {
      await confirmPaidBookingByReference(event.data.reference);
    }

    res.status(200).json(successResponse({ received: true }));
  } catch (err) {
    next(err);
  }
});
