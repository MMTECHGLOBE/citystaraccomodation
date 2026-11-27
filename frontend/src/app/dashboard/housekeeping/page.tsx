'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import {
  fetchHousekeepingQueue,
  HousekeepingQueueResponse,
  markHousekeepingCleaned,
} from '@/lib/api';

export default function HousekeepingDashboardPage() {
  const { staffProfile } = useAuth();
  const [data, setData] = useState<HousekeepingQueueResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [cleaningId, setCleaningId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    try {
      const res = await fetchHousekeepingQueue(staffProfile?.branchId ?? undefined);
      setData(res);
    } catch {
      // keep previous view on transient poll error
    } finally {
      setLoading(false);
    }
  }, [staffProfile?.branchId]);

  useEffect(() => {
    if (!staffProfile) return;
    loadQueue();
    const timer = setInterval(loadQueue, 15_000);
    return () => clearInterval(timer);
  }, [staffProfile, loadQueue]);

  const handleMarkCleaned = async (logId: string, roomNumber: string) => {
    setCleaningId(logId);
    setFeedback(null);
    try {
      await markHousekeepingCleaned(logId, staffProfile?.branchId ?? undefined);
      setFeedback(`Room ${roomNumber} marked CLEANED and automatically restored to AVAILABLE.`);
      await loadQueue();
    } finally {
      setCleaningId(null);
    }
  };

  return (
    <DashboardShell
      title="Housekeeping & Laundry Queue"
      subtitle="Real-Time Dirty Room Alerts • One-Tap Turnover to Available"
      allowedRoles={['housekeeping', 'branch_manager', 'super_admin']}
    >
      {/* Live Alert Header */}
      <div className="bg-surface-card rounded-2xl border border-surface-border p-4 sm:p-5 flex items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
              (data?.pendingCount ?? 0) > 0
                ? 'bg-brand-gold-subtle text-brand-gold border border-brand-gold/40 animate-pulse'
                : 'bg-brand-action-subtle text-brand-action border border-brand-action/30'
            }`}
          >
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-ink-primary">
              {data?.pendingCount ?? 0} Dirty Room{(data?.pendingCount ?? 0) === 1 ? '' : 's'} Pending
            </div>
            <div className="text-xs text-ink-muted">
              Auto-refreshes every 15 seconds when Front Desk checks out a guest
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={loadQueue}
          className="p-2.5 rounded-xl border border-surface-border text-brand-action hover:bg-brand-action-subtle hover:border-brand-action transition"
          title="Refresh Queue"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-brand-action-subtle border border-brand-action/35 text-ink-primary text-xs font-medium">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-ink-muted">
          <Loader2 className="w-4 h-4 animate-spin text-brand-action" /> Loading cleaning queue...
        </div>
      ) : (data?.queue ?? []).length === 0 ? (
        <div className="bg-surface-card rounded-2xl border border-surface-border p-10 text-center space-y-2 shadow-sm">
          <Sparkles className="w-8 h-8 text-brand-action mx-auto" />
          <div className="font-bold text-sm text-ink-primary">All Rooms Sparkling Clean!</div>
          <p className="text-xs text-ink-muted">
            New turnover alerts will appear here immediately after guest check-out.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data?.queue.map((item) => (
            <div
              key={item.id}
              className="bg-surface-card rounded-2xl border-2 border-brand-gold/60 p-5 flex flex-col justify-between gap-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-gold-subtle text-brand-gold border border-brand-gold/30 text-[10px] font-bold uppercase">
                    DIRTY ALERT
                  </span>
                  <h2 className="text-xl font-bold text-ink-primary mt-1.5">
                    Room {item.room.roomNumber}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {item.room.floor} • {item.room.category.name}
                  </p>
                </div>
                <span className="text-[11px] text-ink-muted">
                  {new Date(item.triggeredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <button
                type="button"
                disabled={cleaningId === item.id}
                onClick={() => handleMarkCleaned(item.id, item.room.roomNumber)}
                className="w-full min-h-[52px] rounded-xl bg-brand-action text-ink-inverse font-bold text-sm hover:bg-brand-action-hover disabled:opacity-50 transition flex items-center justify-center gap-2"
              >
                {cleaningId === item.id ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
                <span>Mark as Cleaned</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Recently Cleaned Log */}
      {(data?.recentCleaned ?? []).length > 0 && (
        <section className="bg-surface-card rounded-2xl border border-surface-border p-5 shadow-sm space-y-3">
          <h3 className="font-bold text-sm text-ink-primary">Recently Cleaned Rooms</h3>
          <div className="divide-y divide-surface-border text-xs">
            {data?.recentCleaned.map((c) => (
              <div key={c.id} className="py-2 flex items-center justify-between">
                <span className="text-ink-primary">
                  <strong>Room {c.room.roomNumber}</strong> ({c.room.floor}) — Cleaned by{' '}
                  {c.cleanedStaff?.fullName || 'Housekeeping'}
                </span>
                <span className="text-ink-muted">
                  {c.cleanedAt ? new Date(c.cleanedAt).toLocaleString() : '—'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </DashboardShell>
  );
}
