'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  DoorClosed,
  DoorOpen,
  Loader2,
  Search,
  UserPlus,
} from 'lucide-react';
import { Branch, TransactionPaymentMethod } from '@citystar/shared';
import { DashboardShell } from '@/components/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import {
  fetchFrontDeskOverview,
  fetchPublicBranches,
  frontDeskCheckIn,
  frontDeskCheckOut,
  frontDeskWalkIn,
  FrontDeskOverviewResponse,
} from '@/lib/api';
import { formatNaira } from '@/lib/utils';

const INPUT_CLASS =
  'px-3.5 py-2.5 rounded-xl border border-surface-border bg-surface-card text-xs text-ink-primary placeholder:text-ink-muted/60 focus:outline-none focus:border-brand-action focus:ring-2 focus:ring-brand-action/25 transition';

function getToday(): string {
  return new Date().toISOString().slice(0, 10);
}
function getTomorrow(): string {
  return new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
}

export default function FrontDeskDashboardPage() {
  const { staffProfile } = useAuth();
  const isSuperAdmin = staffProfile?.role === 'super_admin';

  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('');
  const [tab, setTab] = useState<'checkin' | 'walkin' | 'inhouse'>('checkin');
  const [data, setData] = useState<FrontDeskOverviewResponse | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roomPickMap, setRoomPickMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Walk-in form
  const [wCategoryId, setWCategoryId] = useState('');
  const [wRoomId, setWRoomId] = useState('');
  const [wName, setWName] = useState('');
  const [wPhone, setWPhone] = useState('');
  const [wEmail, setWEmail] = useState('');
  const [wCheckIn, setWCheckIn] = useState(getToday());
  const [wCheckOut, setWCheckOut] = useState(getTomorrow());
  const [wPayMethod, setWPayMethod] = useState<TransactionPaymentMethod>('POS');
  const [wAmount, setWAmount] = useState('');
  const [wRef, setWRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!staffProfile) return;
    if (isSuperAdmin) {
      fetchPublicBranches().then((list) => {
        setBranches(list);
        if (list[0]) setBranchId(list[0].id);
      });
    } else if (staffProfile.branchId) {
      setBranchId(staffProfile.branchId);
    }
  }, [staffProfile, isSuperAdmin]);

  const loadOverview = useCallback(async () => {
    if (!branchId) return;
    setLoading(true);
    try {
      const res = await fetchFrontDeskOverview(branchId);
      setData(res);
      if (!wCategoryId && res.categories[0]) {
        setWCategoryId(res.categories[0].id);
        setWAmount(String(res.categories[0].basePricePerNight));
      }
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to load front desk.' });
    } finally {
      setLoading(false);
    }
  }, [branchId, wCategoryId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleCheckIn = async (bookingId: string) => {
    const selectedRoomId = roomPickMap[bookingId];
    if (!selectedRoomId) {
      setFeedback({ type: 'err', text: 'Select a clean (AVAILABLE) physical room before checking in.' });
      return;
    }
    setFeedback(null);
    try {
      await frontDeskCheckIn(bookingId, selectedRoomId, branchId);
      setFeedback({ type: 'ok', text: 'Guest checked in and room marked OCCUPIED.' });
      await loadOverview();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Check-in failed.' });
    }
  };

  const handleCheckOut = async (bookingId: string, roomNumber?: string) => {
    setFeedback(null);
    try {
      await frontDeskCheckOut(bookingId, branchId);
      setFeedback({
        type: 'ok',
        text: `Guest checked out. Room ${roomNumber || ''} switched to DIRTY and Housekeeping alerted!`,
      });
      await loadOverview();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Check-out failed.' });
    }
  };

  const handleWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId || !wCategoryId || !wRoomId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const created = await frontDeskWalkIn({
        branchId,
        categoryId: wCategoryId,
        assignedRoomId: wRoomId,
        guestName: wName,
        guestPhone: wPhone,
        guestEmail: wEmail || '',
        checkInDate: wCheckIn,
        checkOutDate: wCheckOut,
        paymentMethod: wPayMethod,
        paymentReference: wRef || undefined,
        amountPaid: Number(wAmount || 0),
      });
      setFeedback({
        type: 'ok',
        text: `Walk-in guest checked in! Ref: ${created.bookingRef}`,
      });
      setWName('');
      setWPhone('');
      setWEmail('');
      setWRef('');
      setWRoomId('');
      await loadOverview();
      setTab('inhouse');
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Walk-in failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredArrivals = (data?.pendingArrivals ?? []).filter((b) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return b.bookingRef.toLowerCase().includes(q) || b.guestName.toLowerCase().includes(q);
  });

  const walkInEligibleRooms = (data?.availableRooms ?? []).filter(
    (r) => r.categoryId === wCategoryId
  );

  return (
    <DashboardShell
      title="Front Desk & Reception"
      subtitle="Online Check-In Room Assignment • Walk-In Desk • Check-Out & Housekeeping Trigger"
      allowedRoles={['front_desk', 'branch_manager', 'super_admin']}
    >
      {isSuperAdmin && branches.length > 0 && (
        <div className="bg-surface-card rounded-2xl border border-surface-border p-3.5 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-ink-primary">Active Branch:</span>
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-surface-border text-xs font-semibold bg-surface-card text-ink-primary focus:outline-none focus:border-brand-action focus:ring-2 focus:ring-brand-action/25"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium border ${
            feedback.type === 'ok'
              ? 'bg-brand-action-subtle border-brand-action/35 text-ink-primary'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'checkin' as const, label: `Online Check-In (${data?.pendingArrivals.length ?? 0})`, icon: DoorOpen },
          { id: 'walkin' as const, label: 'Walk-In Booking', icon: UserPlus },
          { id: 'inhouse' as const, label: `Active Guests & Check-Out (${data?.inHouseGuests.length ?? 0})`, icon: DoorClosed },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-brand-action text-ink-inverse shadow-sm'
                  : 'bg-surface-card border border-surface-border text-ink-muted hover:border-brand-action hover:text-ink-primary'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-ink-muted">
          <Loader2 className="w-4 h-4 animate-spin text-brand-action" /> Syncing front desk...
        </div>
      ) : tab === 'checkin' ? (
        <section className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-brand-action absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search booking_ref (e.g. DMT-2026-...) or guest name"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-card border border-surface-border text-xs text-ink-primary placeholder:text-ink-muted/60 focus:outline-none focus:border-brand-action focus:ring-2 focus:ring-brand-action/25 transition"
            />
          </div>

          {filteredArrivals.length === 0 ? (
            <div className="bg-surface-card rounded-2xl border border-surface-border p-6 text-center text-xs text-ink-muted">
              No pending online arrivals found.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredArrivals.map((b) => {
                const eligibleRooms = (data?.availableRooms ?? []).filter(
                  (r) => r.categoryId === b.categoryId
                );
                return (
                  <div
                    key={b.id}
                    className="bg-surface-card rounded-2xl border border-surface-border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-ink-primary">{b.bookingRef}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-action-subtle text-brand-action border border-brand-action/30">
                          {b.paymentStatus}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-ink-primary">{b.guestName}</div>
                      <div className="text-xs text-ink-muted">
                        Category: <strong className="text-ink-primary">{b.category?.name}</strong> • {b.checkInDate.slice(0, 10)} to{' '}
                        {b.checkOutDate.slice(0, 10)} • {formatNaira(b.totalAmount)}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <select
                        value={roomPickMap[b.id] || ''}
                        onChange={(e) =>
                          setRoomPickMap((prev) => ({ ...prev, [b.id]: e.target.value }))
                        }
                        className="px-3 py-2.5 rounded-xl border border-surface-border text-xs bg-surface-card text-ink-primary min-w-[200px] focus:outline-none focus:border-brand-action focus:ring-2 focus:ring-brand-action/25"
                      >
                        <option value="">
                          {eligibleRooms.length > 0
                            ? 'Assign Clean Physical Room...'
                            : 'No Clean Rooms Ready'}
                        </option>
                        {eligibleRooms.map((r) => (
                          <option key={r.id} value={r.id}>
                            Room {r.roomNumber} ({r.floor}) — AVAILABLE
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={eligibleRooms.length === 0}
                        onClick={() => handleCheckIn(b.id)}
                        className="px-4 py-2.5 rounded-xl bg-brand-action text-ink-inverse text-xs font-bold hover:bg-brand-action-hover disabled:opacity-40 transition"
                      >
                        Check In
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : tab === 'walkin' ? (
        <form
          onSubmit={handleWalkIn}
          className="bg-surface-card rounded-2xl border border-surface-border p-5 sm:p-6 shadow-sm space-y-4 max-w-3xl"
        >
          <h2 className="font-bold text-base text-ink-primary">Express Walk-In Guest Check-In</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              required
              value={wCategoryId}
              onChange={(e) => {
                const id = e.target.value;
                setWCategoryId(id);
                setWRoomId('');
                const cat = data?.categories.find((c) => c.id === id);
                if (cat) setWAmount(String(cat.basePricePerNight));
              }}
              className={INPUT_CLASS}
            >
              {data?.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {formatNaira(c.basePricePerNight)}/night
                </option>
              ))}
            </select>

            <select
              required
              value={wRoomId}
              onChange={(e) => setWRoomId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">
                {walkInEligibleRooms.length > 0
                  ? 'Select Clean Physical Room...'
                  : 'No Clean Rooms Available'}
              </option>
              {walkInEligibleRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Room {r.roomNumber} ({r.floor})
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              value={wName}
              onChange={(e) => setWName(e.target.value)}
              placeholder="Guest Full Name"
              className={INPUT_CLASS}
            />
            <input
              type="tel"
              required
              value={wPhone}
              onChange={(e) => setWPhone(e.target.value)}
              placeholder="Phone Number"
              className={INPUT_CLASS}
            />
            <input
              type="email"
              value={wEmail}
              onChange={(e) => setWEmail(e.target.value)}
              placeholder="Guest Email (optional)"
              className={INPUT_CLASS}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                required
                value={wCheckIn}
                onChange={(e) => setWCheckIn(e.target.value)}
                className="px-2.5 py-2.5 rounded-xl border border-surface-border bg-surface-card text-xs text-ink-primary focus:outline-none focus:border-brand-action focus:ring-2 focus:ring-brand-action/25"
              />
              <input
                type="date"
                required
                value={wCheckOut}
                onChange={(e) => setWCheckOut(e.target.value)}
                className="px-2.5 py-2.5 rounded-xl border border-surface-border bg-surface-card text-xs text-ink-primary focus:outline-none focus:border-brand-action focus:ring-2 focus:ring-brand-action/25"
              />
            </div>

            <select
              value={wPayMethod}
              onChange={(e) => setWPayMethod(e.target.value as TransactionPaymentMethod)}
              className={INPUT_CLASS}
            >
              <option value="POS">POS Terminal</option>
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
            </select>

            <input
              type="number"
              required
              min={0}
              value={wAmount}
              onChange={(e) => setWAmount(e.target.value)}
              placeholder="Amount Paid (₦)"
              className={INPUT_CLASS}
            />
            <input
              type="text"
              value={wRef}
              onChange={(e) => setWRef(e.target.value)}
              placeholder="POS / Transfer Slip Ref (optional)"
              className={`sm:col-span-2 ${INPUT_CLASS}`}
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !wRoomId}
            className="px-5 py-3 rounded-xl bg-brand-action text-ink-inverse text-xs font-bold hover:bg-brand-action-hover disabled:opacity-40 transition"
          >
            {submitting ? 'Processing Walk-In...' : 'Complete Payment & Check In Guest'}
          </button>
        </form>
      ) : (
        <section className="space-y-3">
          {(data?.inHouseGuests ?? []).length === 0 ? (
            <div className="bg-surface-card rounded-2xl border border-surface-border p-6 text-center text-xs text-ink-muted">
              No active checked-in guests right now.
            </div>
          ) : (
            data?.inHouseGuests.map((g) => (
              <div
                key={g.id}
                className="bg-surface-card rounded-2xl border border-surface-border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-brand-action-subtle text-brand-action border border-brand-action/30 font-bold text-xs">
                      Room {g.assignedRoom?.roomNumber || '—'}
                    </span>
                    <span className="font-mono text-xs text-ink-muted">{g.bookingRef}</span>
                  </div>
                  <div className="font-bold text-sm text-ink-primary">{g.guestName}</div>
                  <div className="text-xs text-ink-muted">
                    {g.category?.name} • Out: {g.checkOutDate.slice(0, 10)} • {g.guestPhone}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleCheckOut(g.id, g.assignedRoom?.roomNumber)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 text-ink-inverse text-xs font-bold hover:bg-red-700 transition"
                >
                  <CheckCircle2 className="w-4 h-4" /> Check Out &amp; Alert Housekeeping
                </button>
              </div>
            ))
          )}
        </section>
      )}
    </DashboardShell>
  );
}
