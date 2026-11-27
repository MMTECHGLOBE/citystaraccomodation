'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Loader2, Receipt } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { AccountsLedgerResponse, fetchAccountsLedger } from '@/lib/api';
import { formatNaira } from '@/lib/utils';

export default function AccountsDashboardPage() {
  const { staffProfile } = useAuth();
  const [ledger, setLedger] = useState<AccountsLedgerResponse | null>(null);
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadLedger = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAccountsLedger({
        branchId: staffProfile?.branchId ?? undefined,
        method: methodFilter,
      });
      setLedger(data);
    } finally {
      setLoading(false);
    }
  }, [staffProfile?.branchId, methodFilter]);

  useEffect(() => {
    if (staffProfile) loadLedger();
  }, [staffProfile, loadLedger]);

  const exportCsv = () => {
    if (!ledger) return;
    const rows = [
      ['Reference', 'Booking Ref', 'Branch', 'Guest', 'Category', 'Method', 'Status', 'Amount (NGN)', 'Verified At'],
      ...ledger.transactions.map((t) => [
        t.reference,
        t.booking.bookingRef,
        t.branch.name,
        t.booking.guestName,
        t.booking.category.name,
        t.method,
        t.status,
        String(t.amount),
        t.verifiedAt || '',
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `travelview-accounts-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell
      title="Accounts & Finance Ledger"
      subtitle="Paystack Verifications • Walk-In POS/Cash Logs • Reconciliation & CSV Export"
      allowedRoles={['accounts', 'branch_manager', 'corporate_viewer', 'super_admin']}
    >
      {/* Totals by Method */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="col-span-2 lg:col-span-1 bg-brand-navy text-ink-inverse rounded-2xl p-4 shadow-sm border border-brand-action/40">
          <div className="text-[11px] text-ink-inverse/80 font-semibold">Total Verified Revenue</div>
          <div className="text-xl font-bold mt-1">
            {formatNaira(ledger?.totalVerifiedRevenue ?? 0)}
          </div>
        </div>
        {['PAYSTACK', 'POS', 'BANK_TRANSFER', 'CASH'].map((m) => (
          <div key={m} className="bg-surface-card rounded-2xl border border-surface-border p-4 shadow-sm">
            <div className="text-[11px] text-ink-muted font-semibold">{m.replace('_', ' ')}</div>
            <div className="text-lg font-bold text-ink-primary mt-1">
              {formatNaira(ledger?.totalsByMethod[m] ?? 0)}
            </div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['ALL', 'PAYSTACK', 'POS', 'BANK_TRANSFER', 'CASH'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethodFilter(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                methodFilter === m
                  ? 'bg-brand-action text-ink-inverse shadow-xs'
                  : 'bg-surface-card border border-surface-border text-ink-muted hover:border-brand-action hover:text-ink-primary'
              }`}
            >
              {m.replace('_', ' ')}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-action text-ink-inverse text-xs font-bold hover:bg-brand-action-hover transition"
        >
          <Download className="w-4 h-4" /> Export CSV Report
        </button>
      </div>

      {/* Ledger Table */}
      <section className="bg-surface-card rounded-2xl border border-surface-border shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-border flex items-center justify-between">
          <h2 className="font-bold text-sm text-ink-primary flex items-center gap-2">
            <Receipt className="w-4 h-4 text-brand-action" /> Live Payment Feed
          </h2>
          <span className="text-xs text-ink-muted">{ledger?.transactions.length ?? 0} entries</span>
        </div>

        {loading ? (
          <div className="p-8 flex items-center justify-center gap-2 text-xs text-ink-muted">
            <Loader2 className="w-4 h-4 animate-spin text-brand-action" /> Loading ledger...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-canvas text-ink-muted uppercase text-[10px]">
                <tr>
                  <th className="px-5 py-3">Booking / Ref</th>
                  <th className="px-5 py-3">Guest &amp; Category</th>
                  <th className="px-5 py-3">Branch</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {(ledger?.transactions ?? []).map((tx) => (
                  <tr key={tx.id} className="hover:bg-surface-canvas/50 transition">
                    <td className="px-5 py-3">
                      <div className="font-mono font-bold text-ink-primary">{tx.booking.bookingRef}</div>
                      <div className="text-[10px] text-ink-muted font-mono">{tx.reference}</div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-semibold text-ink-primary">{tx.booking.guestName}</div>
                      <div className="text-[11px] text-ink-muted">{tx.booking.category.name}</div>
                    </td>
                    <td className="px-5 py-3 text-ink-muted">{tx.branch.name}</td>
                    <td className="px-5 py-3 font-semibold text-ink-primary">{tx.method}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          tx.status === 'SUCCESS'
                            ? 'bg-brand-action-subtle text-brand-action border border-brand-action/30'
                            : tx.status === 'PENDING'
                            ? 'bg-brand-gold-subtle text-brand-gold border border-brand-gold/30'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-bold text-brand-action">
                      {formatNaira(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardShell>
  );
}
