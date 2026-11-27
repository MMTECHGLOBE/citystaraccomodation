'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  ChefHat,
  DoorOpen,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Palette,
  Receipt,
  Sparkles,
  X,
} from 'lucide-react';
import { ROLE_LABELS, StaffRole } from '@citystar/shared';
import { useAuth } from '@/context/AuthContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';

interface NavLink {
  label: string;
  href: string;
  roles: StaffRole[];
  icon: React.ComponentType<{ className?: string }>;
}

const DASHBOARD_LINKS: NavLink[] = [
  {
    label: 'Corporate HQ',
    href: '/dashboard/corporate',
    roles: ['super_admin', 'corporate_viewer'],
    icon: LayoutDashboard,
  },
  {
    label: 'Website & Brand CMS',
    href: '/dashboard/branding',
    roles: ['super_admin'],
    icon: Palette,
  },
  {
    label: 'Branch Operations',
    href: '/dashboard/branch',
    roles: ['super_admin', 'branch_manager'],
    icon: Building2,
  },
  {
    label: 'Front Desk',
    href: '/dashboard/front-desk',
    roles: ['super_admin', 'branch_manager', 'front_desk'],
    icon: DoorOpen,
  },
  {
    label: 'Housekeeping',
    href: '/dashboard/housekeeping',
    roles: ['super_admin', 'branch_manager', 'housekeeping'],
    icon: Sparkles,
  },
  {
    label: 'Accounts & Finance',
    href: '/dashboard/accounts',
    roles: ['super_admin', 'corporate_viewer', 'branch_manager', 'accounts'],
    icon: Receipt,
  },
  {
    label: 'Kitchen & Ops',
    href: '/dashboard/kitchen',
    roles: ['super_admin', 'branch_manager', 'kitchen', 'procurement', 'food_and_beverage'],
    icon: ChefHat,
  },
];

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  allowedRoles: StaffRole[];
  children: React.ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  allowedRoles,
  children,
}: DashboardShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, staffProfile, defaultDashboard, loading, signOut } = useAuth();
  const { settings } = useSiteSettings();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!staffProfile) {
      router.replace('/');
      return;
    }
    if (!allowedRoles.includes(staffProfile.role)) {
      router.replace(defaultDashboard);
    }
  }, [loading, user, staffProfile, allowedRoles, defaultDashboard, router]);

  if (loading || !user || !staffProfile || !allowedRoles.includes(staffProfile.role)) {
    return (
      <div className="min-h-screen bg-surface-canvas flex flex-col items-center justify-center gap-3 text-brand-navy">
        <Loader2 className="w-8 h-8 animate-spin text-brand-teal" />
        <span className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
          Verifying Workspace Clearance...
        </span>
      </div>
    );
  }

  const visibleLinks = DASHBOARD_LINKS.filter((item) => item.roles.includes(staffProfile.role));

  const handleLogout = async () => {
    await signOut();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen bg-surface-canvas flex flex-col md:flex-row">
      {/* Mobile Overlay */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-40 bg-brand-navy/60 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`${
          drawerOpen ? 'fixed inset-y-0 left-0 z-50 w-72 flex' : 'hidden'
        } md:flex md:w-64 flex-col bg-surface-card border-r border-surface-border flex-shrink-0`}
      >
        <div className="p-5 border-b border-surface-border flex items-center justify-between">
          <Link href={defaultDashboard} className="flex items-center gap-3 min-w-0">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.websiteName}
                className="w-10 h-10 rounded-xl object-contain bg-surface-card border border-surface-border p-1 flex-shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-brand-navy text-ink-inverse border border-brand-gold/40 font-serif font-bold flex items-center justify-center flex-shrink-0">
                {settings.monogram || 'TV'}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-bold text-sm text-brand-navy leading-tight truncate">
                {settings.websiteName}
              </div>
              <div className="text-[11px] text-ink-muted truncate max-w-[140px]">
                {staffProfile.branch ? staffProfile.branch.name : 'Corporate HQ (Abuja)'}
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="md:hidden p-2 rounded-lg text-ink-muted hover:bg-surface-canvas"
            aria-label="Close Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-4 flex-1 space-y-1">
          {visibleLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-brand-navy text-ink-inverse shadow-sm'
                    : 'text-ink-muted hover:bg-surface-canvas hover:text-brand-navy'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-brand-teal-subtle' : 'text-brand-teal'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-surface-border bg-surface-canvas">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-ink-primary truncate">
                {staffProfile.fullName}
              </div>
              <div className="text-[11px] text-brand-teal font-semibold truncate">
                {ROLE_LABELS[staffProfile.role]}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-lg text-ink-muted hover:text-red-600 hover:bg-red-50 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-surface-card border-b border-surface-border px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden p-2 rounded-xl text-ink-muted hover:bg-surface-canvas"
              aria-label="Open Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-brand-navy truncate">{title}</h1>
              {subtitle && <p className="text-xs text-ink-muted truncate">{subtitle}</p>}
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-brand-gold-subtle text-brand-gold border border-brand-gold/30">
            {staffProfile.branch ? `${staffProfile.branch.name} (${staffProfile.branch.state})` : 'Global HQ Clearance'}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">{children}</main>
      </div>
    </div>
  );
}
