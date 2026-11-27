import {
  BRANCH_ROLES,
  CORPORATE_ROLES,
  DepartmentKey,
  Permission,
  StaffRole,
} from './types';

// =============================================================================
// RBAC PERMISSION MATRIX & ROLE ROUTING HELPERS
// =============================================================================

export const ROLE_PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  super_admin: [
    'corporate:read',
    'corporate:branches:write',
    'corporate:staff:invite',
    'corporate:impersonate',
    'branch:read',
    'branch:categories:write',
    'branch:rooms:write',
    'branch:rooms:maintenance',
    'branch:staff:invite',
    'branch:staff:status',
    'frontdesk:bookings:read',
    'frontdesk:checkin',
    'frontdesk:checkout',
    'frontdesk:walkin',
    'housekeeping:read',
    'housekeeping:clean',
    'accounts:read',
    'accounts:export',
    'kitchen:read',
    'procurement:read',
    'fnb:read',
  ],
  corporate_viewer: [
    'corporate:read',
    'branch:read',
    'accounts:read',
    'accounts:export',
  ],
  branch_manager: [
    'branch:read',
    'branch:categories:write',
    'branch:rooms:write',
    'branch:rooms:maintenance',
    'branch:staff:invite',
    'branch:staff:status',
    'frontdesk:bookings:read',
    'frontdesk:checkin',
    'frontdesk:checkout',
    'frontdesk:walkin',
    'housekeeping:read',
    'housekeeping:clean',
    'accounts:read',
    'accounts:export',
    'kitchen:read',
    'procurement:read',
    'fnb:read',
  ],
  front_desk: [
    'branch:read',
    'frontdesk:bookings:read',
    'frontdesk:checkin',
    'frontdesk:checkout',
    'frontdesk:walkin',
  ],
  housekeeping: [
    'branch:read',
    'housekeeping:read',
    'housekeeping:clean',
  ],
  accounts: [
    'branch:read',
    'accounts:read',
    'accounts:export',
  ],
  kitchen: [
    'branch:read',
    'kitchen:read',
  ],
  procurement: [
    'branch:read',
    'procurement:read',
  ],
  food_and_beverage: [
    'branch:read',
    'fnb:read',
  ],
};

/**
 * Maps each branch staff role to its required branch department key.
 * Branch managers can only invite a role if that department is configured/active on their branch.
 */
export const ROLE_TO_DEPARTMENT_KEY: Partial<Record<StaffRole, DepartmentKey>> = {
  branch_manager: 'admin',
  front_desk: 'front_desk',
  housekeeping: 'housekeeping',
  accounts: 'accounts',
  kitchen: 'kitchen',
  procurement: 'procurement',
  food_and_beverage: 'food_and_beverage',
};

export const ROLE_LABELS: Record<StaffRole, string> = {
  super_admin: 'Super Admin (Corporate HQ)',
  corporate_viewer: 'Corporate Viewer (Read-Only)',
  branch_manager: 'Branch Manager',
  front_desk: 'Front Desk / Reception',
  housekeeping: 'Housekeeping & Laundry',
  accounts: 'Accounts & Finance',
  kitchen: 'Kitchen',
  procurement: 'Procurement & Store',
  food_and_beverage: 'Food & Beverages',
};

export function isCorporateRole(role: StaffRole): boolean {
  return CORPORATE_ROLES.includes(role);
}

export function isBranchRole(role: StaffRole): boolean {
  return BRANCH_ROLES.includes(role);
}

export function getPermissionsForRole(role: StaffRole): Permission[] {
  return [...ROLE_PERMISSIONS[role]];
}

export function hasPermission(role: StaffRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/**
 * Enforces invite hierarchy:
 * - super_admin can invite super_admin, corporate_viewer, or branch_manager (and any branch role if needed)
 * - branch_manager can invite non-corporate operational staff strictly within their branch
 */
export function canInviteRole(inviterRole: StaffRole, targetRole: StaffRole): boolean {
  if (inviterRole === 'super_admin') {
    return true;
  }

  if (inviterRole === 'branch_manager') {
    const allowedTargets: StaffRole[] = [
      'front_desk',
      'housekeeping',
      'accounts',
      'kitchen',
      'procurement',
      'food_and_beverage',
    ];
    return allowedTargets.includes(targetRole);
  }

  return false;
}

/**
 * Unified Login auto-redirect path resolver based on StaffRole (or null for customer).
 */
export function getDashboardRouteForRole(role: StaffRole | null | undefined): string {
  switch (role) {
    case 'super_admin':
    case 'corporate_viewer':
      return '/dashboard/corporate';
    case 'branch_manager':
      return '/dashboard/branch';
    case 'front_desk':
      return '/dashboard/front-desk';
    case 'housekeeping':
      return '/dashboard/housekeeping';
    case 'accounts':
      return '/dashboard/accounts';
    case 'kitchen':
    case 'procurement':
    case 'food_and_beverage':
      return '/dashboard/kitchen';
    default:
      return '/';
  }
}
