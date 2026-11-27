'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Branch, ROLE_LABELS, StaffProfile, StaffRole } from '@citystar/shared';
import { BedDouble, Loader2, Plus, UserCheck, UserPlus, UserX, Wrench } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import {
  createOpsCategory,
  createOpsRoom,
  fetchOpsCategories,
  fetchPublicBranches,
  fetchStaffList,
  inviteStaff,
  OpsCategoryWithRooms,
  toggleRoomMaintenance,
  updateOpsCategory,
  updateStaffStatus,
} from '@/lib/api';
import { formatNaira } from '@/lib/utils';

const BRANCH_INVITABLE_ROLES: StaffRole[] = [
  'front_desk',
  'housekeeping',
  'accounts',
  'kitchen',
  'procurement',
  'food_and_beverage',
];

function BranchManagerContent() {
  const searchParams = useSearchParams();
  const { staffProfile } = useAuth();
  const isSuperAdmin = staffProfile?.role === 'super_admin';

  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [categories, setCategories] = useState<OpsCategoryWithRooms[]>([]);
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Category Form
  const [catName, setCatName] = useState('');
  const [catRate, setCatRate] = useState('');
  const [catMaxGuests, setCatMaxGuests] = useState('2');

  // Room Form
  const [roomCategoryId, setRoomCategoryId] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [roomFloor, setRoomFloor] = useState('Floor 1');

  // Invite Form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<StaffRole>('front_desk');

  useEffect(() => {
    if (!staffProfile) return;
    if (isSuperAdmin) {
      fetchPublicBranches().then((list) => {
        setBranches(list);
        const queryBranch = searchParams.get('branchId');
        setSelectedBranchId(queryBranch || list[0]?.id || '');
      });
    } else if (staffProfile.branchId) {
      setSelectedBranchId(staffProfile.branchId);
    }
  }, [staffProfile, isSuperAdmin, searchParams]);

  const loadBranchWorkspace = useCallback(async () => {
    if (!selectedBranchId) return;
    try {
      const [catData, staffData] = await Promise.all([
        fetchOpsCategories(selectedBranchId),
        fetchStaffList(selectedBranchId),
      ]);
      setCategories(catData);
      setStaff(staffData);
      if (!roomCategoryId && catData.length > 0) setRoomCategoryId(catData[0].id);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to load branch data.' });
    }
  }, [selectedBranchId, roomCategoryId]);

  useEffect(() => {
    loadBranchWorkspace();
  }, [loadBranchWorkspace]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranchId) return;
    setFeedback(null);
    try {
      const slug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      await createOpsCategory({
        branchId: selectedBranchId,
        name: catName,
        slug,
        basePricePerNight: Number(catRate),
        maxGuests: Number(catMaxGuests),
        amenities: ['Air Conditioning', 'High-Speed Wi-Fi', '24/7 Power'],
        images: ['/hero-main.jpg'],
        isActive: true,
      });
      setCatName('');
      setCatRate('');
      setFeedback({ type: 'ok', text: `Room category "${catName}" created.` });
      await loadBranchWorkspace();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Category creation failed.' });
    }
  };

  const handleQuickRateUpdate = async (cat: OpsCategoryWithRooms) => {
    const input = window.prompt(`Enter new nightly rate (₦) for ${cat.name}:`, String(cat.basePricePerNight));
    if (!input) return;
    const rate = Number(input);
    if (Number.isNaN(rate) || rate <= 0) return;
    try {
      await updateOpsCategory(cat.id, { branchId: selectedBranchId, basePricePerNight: rate });
      setFeedback({ type: 'ok', text: `Updated ${cat.name} nightly rate to ${formatNaira(rate)}.` });
      await loadBranchWorkspace();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Rate update failed.' });
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranchId || !roomCategoryId) return;
    setFeedback(null);
    try {
      await createOpsRoom({
        branchId: selectedBranchId,
        categoryId: roomCategoryId,
        roomNumber,
        floor: roomFloor,
        status: 'AVAILABLE',
      });
      setRoomNumber('');
      setFeedback({ type: 'ok', text: `Physical room ${roomNumber} added.` });
      await loadBranchWorkspace();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to add room.' });
    }
  };

  const handleToggleMaintenance = async (
    room: OpsCategoryWithRooms['rooms'][number]
  ) => {
    const turningOn = room.status !== 'MAINTENANCE';
    const reason = turningOn
      ? window.prompt(`Maintenance reason for Room ${room.roomNumber}:`, 'AC / Plumbing service') || 'Maintenance'
      : undefined;
    try {
      await toggleRoomMaintenance(room.id, {
        branchId: selectedBranchId,
        maintenance: turningOn,
        maintenanceReason: reason,
      });
      setFeedback({
        type: 'ok',
        text: turningOn
          ? `Room ${room.roomNumber} moved to MAINTENANCE (excluded from online inventory).`
          : `Room ${room.roomNumber} restored to AVAILABLE.`,
      });
      await loadBranchWorkspace();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Toggle failed.' });
    }
  };

  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await inviteStaff({
        email: inviteEmail,
        fullName: inviteName,
        role: inviteRole,
        branchId: selectedBranchId,
      });
      setInviteEmail('');
      setInviteName('');
      setFeedback({ type: 'ok', text: `Invited ${res.staffProfile.fullName} to this branch.` });
      await loadBranchWorkspace();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Invite failed.' });
    }
  };

  const allRooms = categories.flatMap((c) => c.rooms);

  return (
    <DashboardShell
      title="Branch Manager Console"
      subtitle="Room Categories, Physical Room Inventory, Maintenance Locks & Branch Staff"
      allowedRoles={['branch_manager', 'super_admin']}
    >
      {isSuperAdmin && branches.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-brand-forest">Super Admin Branch Switcher:</span>
          <select
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name} ({b.state})</option>
            ))}
          </select>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Inventory KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Rooms', val: allRooms.length },
          { label: 'Available (Clean)', val: allRooms.filter((r) => r.status === 'AVAILABLE').length },
          { label: 'Occupied', val: allRooms.filter((r) => r.status === 'OCCUPIED').length },
          { label: 'Dirty (Housekeeping)', val: allRooms.filter((r) => r.status === 'DIRTY').length },
          { label: 'Maintenance', val: allRooms.filter((r) => r.status === 'MAINTENANCE').length },
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="text-[11px] text-brand-muted font-semibold">{k.label}</div>
            <div className="text-2xl font-bold text-brand-ink mt-1">{k.val}</div>
          </div>
        ))}
      </div>

      {/* Add Category & Add Physical Room */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleCreateCategory}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm"
        >
          <h2 className="font-bold text-sm text-brand-ink flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-forest" /> Add Room Category
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name"
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
            <input
              type="number"
              required
              min={1000}
              value={catRate}
              onChange={(e) => setCatRate(e.target.value)}
              placeholder="Nightly Rate (₦)"
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
            <input
              type="number"
              required
              min={1}
              max={10}
              value={catMaxGuests}
              onChange={(e) => setCatMaxGuests(e.target.value)}
              placeholder="Max Guests"
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-brand-forest text-white text-xs font-bold">
            Create Category
          </button>
        </form>

        <form
          onSubmit={handleAddRoom}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm"
        >
          <h2 className="font-bold text-sm text-brand-ink flex items-center gap-2">
            <BedDouble className="w-4 h-4 text-brand-forest" /> Add Physical Room Number
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={roomCategoryId}
              onChange={(e) => setRoomCategoryId(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              placeholder="Room # (e.g. 218)"
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
            <input
              type="text"
              required
              value={roomFloor}
              onChange={(e) => setRoomFloor(e.target.value)}
              placeholder="Floor"
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-brand-forest text-white text-xs font-bold">
            Add Physical Room
          </button>
        </form>
      </div>

      {/* Room Categories & Physical Room Maintenance Grid */}
      <section className="space-y-4">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-sm text-brand-ink">{cat.name}</h3>
                <div className="text-xs text-brand-muted">
                  {formatNaira(cat.basePricePerNight)} / night • Max {cat.maxGuests} guests • {cat.rooms.length} rooms
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleQuickRateUpdate(cat)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:border-brand-forest"
              >
                Edit Rate
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {cat.rooms.map((room) => (
                <div
                  key={room.id}
                  className={`p-2.5 rounded-xl border text-xs flex flex-col justify-between gap-2 ${
                    room.status === 'AVAILABLE'
                      ? 'bg-emerald-50 border-emerald-200'
                      : room.status === 'OCCUPIED'
                      ? 'bg-blue-50 border-blue-200'
                      : room.status === 'DIRTY'
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-red-50 border-red-200'
                  }`}
                >
                  <div>
                    <div className="font-bold text-brand-ink">Room {room.roomNumber}</div>
                    <div className="text-[10px] font-bold uppercase opacity-75">{room.status}</div>
                  </div>
                  {room.status !== 'OCCUPIED' && (
                    <button
                      type="button"
                      onClick={() => handleToggleMaintenance(room)}
                      className="inline-flex items-center justify-center gap-1 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-semibold hover:border-brand-ink"
                    >
                      <Wrench className="w-3 h-3" />
                      {room.status === 'MAINTENANCE' ? 'Restore' : 'Maint.'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Branch Staff Manager */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <h2 className="font-bold text-sm text-brand-ink flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-brand-forest" /> Branch Staff &amp; Department Access
        </h2>

        <form onSubmit={handleInviteStaff} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="text"
            required
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            placeholder="Full Name"
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="Staff Email"
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as StaffRole)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white"
          >
            {BRANCH_INVITABLE_ROLES.map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
          <button type="submit" className="px-4 py-2.5 rounded-xl bg-brand-forest text-white text-xs font-bold">
            Invite Staff
          </button>
        </form>

        <div className="divide-y divide-slate-100 text-xs">
          {staff.map((m) => (
            <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-brand-ink">{m.fullName} ({ROLE_LABELS[m.role]})</div>
                <div className="text-[11px] text-brand-muted">{m.email}</div>
              </div>
              {m.id !== staffProfile?.id && m.role !== 'branch_manager' && (
                <button
                  type="button"
                  onClick={() => updateStaffStatus(m.id, !m.isActive).then(loadBranchWorkspace)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    m.isActive ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {m.isActive ? <><UserX className="w-3 h-3" /> Revoke</> : <><UserCheck className="w-3 h-3" /> Activate</>}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}

export default function BranchManagerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-canvas flex items-center justify-center text-brand-forest">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      }
    >
      <BranchManagerContent />
    </Suspense>
  );
}
