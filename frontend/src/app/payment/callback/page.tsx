'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { verifyPaystackReference } from '@/lib/api';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';

function PaymentCallbackContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get('reference') || searchParams.get('trxref') || '';

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [bookingRef, setBookingRef] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (!reference) {
      setStatus('error');
      setErrorMsg('Missing payment reference.');
      return;
    }

    verifyPaystackReference(reference)
      .then((res) => {
        setBookingRef(res.bookingRef);
        setStatus('success');
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Payment verification failed.');
        setStatus('error');
      });
  }, [reference]);

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas text-ink-primary">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl bg-surface-card border border-surface-border p-8 text-center space-y-4 shadow-lg">
          {status === 'verifying' && (
            <>
              <Loader2 className="w-10 h-10 text-brand-action animate-spin mx-auto" />
              <h1 className="font-serif text-xl font-bold text-ink-primary">
                Verifying Paystack Payment...
              </h1>
              <p className="text-xs text-ink-muted">
                Please wait while we confirm your transaction.
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <CheckCircle2 className="w-12 h-12 text-brand-action mx-auto" />
              <h1 className="font-serif text-2xl font-bold text-ink-primary">
                Payment Verified &amp; Confirmed!
              </h1>
              <p className="text-xs text-ink-muted">
                Your confirmation email &amp; SMS receipt have been dispatched.
              </p>
              <div className="p-4 rounded-2xl bg-brand-action-subtle border border-dashed border-brand-action">
                <div className="text-[10px] uppercase tracking-widest text-brand-action font-bold">
                  Booking Reference
                </div>
                <div className="font-mono text-2xl font-black text-ink-primary mt-1">
                  {bookingRef}
                </div>
              </div>
              <Link
                href="/manage-booking"
                className="block w-full py-3 rounded-xl bg-brand-action text-ink-inverse text-xs font-bold hover:bg-brand-action-hover transition"
              >
                Manage Bookings
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
              <h1 className="font-serif text-xl font-bold text-ink-primary">
                Verification Incomplete
              </h1>
              <p className="text-xs text-red-700">{errorMsg}</p>
              <Link
                href="/"
                className="block w-full py-3 rounded-xl border border-surface-border text-xs font-semibold text-ink-primary hover:border-brand-action"
              >
                Return Home
              </Link>
            </>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-canvas flex items-center justify-center text-brand-action">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      }
    >
      <PaymentCallbackContent />
    </Suspense>
  );
}
