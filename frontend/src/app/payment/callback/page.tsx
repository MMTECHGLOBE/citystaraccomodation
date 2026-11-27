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
    <div className="min-h-screen flex flex-col bg-brand-obsidian text-white">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl bg-brand-card border border-white/15 p-8 text-center space-y-4">
          {status === 'verifying' && (
            <>
              <Loader2 className="w-10 h-10 text-brand-gold animate-spin mx-auto" />
              <h1 className="font-serif text-xl font-bold">Verifying Paystack Payment...</h1>
              <p className="text-xs text-gray-400">Please wait while we confirm your transaction.</p>
            </>
          )}

          {status === 'success' && (
            <>
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h1 className="font-serif text-2xl font-bold">Payment Verified &amp; Confirmed!</h1>
              <p className="text-xs text-gray-300">
                Your confirmation email &amp; SMS receipt have been dispatched.
              </p>
              <div className="p-4 rounded-2xl bg-brand-obsidian border border-dashed border-brand-gold/50">
                <div className="text-[10px] uppercase tracking-widest text-gray-400">Booking Reference</div>
                <div className="font-mono text-2xl font-black text-brand-gold mt-1">{bookingRef}</div>
              </div>
              <Link
                href="/manage-booking"
                className="block w-full py-3 rounded-xl bg-brand-gold text-brand-obsidian text-xs font-bold"
              >
                View / Print Receipt
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
              <h1 className="font-serif text-xl font-bold">Verification Incomplete</h1>
              <p className="text-xs text-red-200">{errorMsg}</p>
              <Link
                href="/"
                className="block w-full py-3 rounded-xl border border-white/15 text-xs font-semibold"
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
        <div className="min-h-screen bg-brand-obsidian flex items-center justify-center text-brand-gold">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      }
    >
      <PaymentCallbackContent />
    </Suspense>
  );
}
