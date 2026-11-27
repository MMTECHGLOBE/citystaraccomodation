'use client';

import React from 'react';
import { ChefHat, Clock, ShieldCheck } from 'lucide-react';
import { ROLE_LABELS } from '@citystar/shared';
import { DashboardShell } from '@/components/DashboardShell';
import { useAuth } from '@/context/AuthContext';

export default function KitchenDashboardPage() {
  const { staffProfile } = useAuth();

  return (
    <DashboardShell
      title="Kitchen & Departmental Operations"
      subtitle="Branch Department Workspace • Scoped & Ready for F&B / Room Service Expansion"
      allowedRoles={['kitchen', 'procurement', 'food_and_beverage', 'branch_manager', 'super_admin']}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-card rounded-2xl border border-surface-border p-5 shadow-sm space-y-1">
          <div className="text-[11px] uppercase font-bold text-ink-muted">Active Branch</div>
          <div className="text-lg font-bold text-ink-primary">
            {staffProfile?.branch?.name || 'Corporate HQ (All Branches)'}
          </div>
        </div>
        <div className="bg-surface-card rounded-2xl border border-surface-border p-5 shadow-sm space-y-1">
          <div className="text-[11px] uppercase font-bold text-ink-muted">Assigned Department</div>
          <div className="text-lg font-bold text-brand-action">
            {staffProfile?.department?.name || (staffProfile ? ROLE_LABELS[staffProfile.role] : 'Kitchen')}
          </div>
        </div>
        <div className="bg-surface-card rounded-2xl border border-surface-border p-5 shadow-sm space-y-1">
          <div className="text-[11px] uppercase font-bold text-ink-muted">Active Shift Officer</div>
          <div className="text-lg font-bold text-ink-primary flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-action" /> {staffProfile?.fullName}
          </div>
        </div>
      </div>

      <div className="bg-surface-card rounded-2xl border border-surface-border p-6 space-y-3 shadow-sm">
        <div className="flex items-center gap-2 text-ink-primary font-bold text-sm">
          <ChefHat className="w-5 h-5 text-brand-action" />
          <span>Department Module Mounted &amp; Branch-Isolated</span>
        </div>
        <p className="text-xs text-ink-muted leading-relaxed">
          This workspace is authenticated via Supabase JWT + PostgreSQL `staff_profiles` and locked
          to your assigned branch. Phase 2 F&amp;B POS orders, kitchen prep tickets, and store
          procurement requisitions mount directly inside this shell without modifying RBAC or routing.
        </p>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-action bg-brand-action-subtle border border-brand-action/30 px-3 py-1.5 rounded-lg">
          <ShieldCheck className="w-4 h-4" /> Branch Scope Verified
        </div>
      </div>
    </DashboardShell>
  );
}
