// User Repository — Supabase-only cloud-direct (Phase 10b). Backed by `staff_users`.
// Login is username + password (hashed). No PIN `users` table, no P2P outbox, no Dexie.
// Per-user privileges are persisted in the `permissions` JSON column so they sync to every
// device and drive enforcement; when a flag is absent we fall back to the role default.

import { localQuery, localQueryOne, insertRow, updateRow } from '../../../data';
import { User } from '../../../types';
import { hashPin } from '../../auth/pinCrypto';
import {
  ALL_PERMISSIONS,
  LEGACY_FLAG_TO_PERMISSION,
  resolvePermissions,
  type Permission,
} from '../../permissions';

function parsePermissions(raw: any): Record<string, any> {
  if (!raw) return {};
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return obj && typeof obj === 'object' ? obj : {};
  } catch {
    return {};
  }
}

/**
 * Build the stored permissions JSON from a unified permissions map (+ legacy camelCase
 * aliases kept in sync for backward compatibility and the separate PIN gate flag).
 */
function buildPermissions(src: Record<string, any>): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  const perms = src.permissions && typeof src.permissions === 'object' ? src.permissions : {};
  for (const key of ALL_PERMISSIONS) {
    if (typeof perms[key] === 'boolean') out[key] = perms[key];
    else if (typeof src[key] === 'boolean') out[key] = src[key];
  }
  for (const [legacyKey, permKey] of Object.entries(LEGACY_FLAG_TO_PERMISSION)) {
    if (typeof src[legacyKey] === 'boolean') {
      out[legacyKey] = src[legacyKey];
      // A legacy quick-toggle also updates the unified permission key.
      if (typeof perms[permKey] !== 'boolean' && typeof src[permKey] !== 'boolean') {
        out[permKey] = src[legacyKey];
      }
    } else if (typeof out[permKey] === 'boolean') {
      out[legacyKey] = out[permKey];
    }
  }
  if (typeof src.requirePinOnSale === 'boolean') out.requirePinOnSale = src.requirePinOnSale;
  return out;
}

export interface CreateUserInput {
  name: string;
  username: string;
  pin: string;
  role: 'admin' | 'manager' | 'cashier' | 'salesman';
  email?: string;
  avatar?: string;
  canEditPrice?: boolean;
  canEditProduct?: boolean;
  canGiveDiscount?: boolean;
  canDeleteSale?: boolean;
  canViewProfit?: boolean;
  canManageStock?: boolean;
  canManagePO?: boolean;
  canViewRecords?: boolean;
  canEditSale?: boolean;
  canViewExpiry?: boolean;
  requirePinOnSale?: boolean;
  permissions?: Record<string, boolean>;
}

export function mapRowToUser(row: any): User {
  const role = (row.role || 'cashier') as User['role'];
  const raw = parsePermissions(row.permissions);
  // Legacy dedicated column fallback for expiry visibility.
  const overrides: Record<string, any> = { ...raw };
  if (
    typeof raw.view_expiry !== 'boolean' &&
    typeof raw.canViewExpiry !== 'boolean' &&
    row.can_view_expiry !== undefined
  ) {
    overrides.canViewExpiry = Boolean(row.can_view_expiry);
  }
  const effective = resolvePermissions(role, overrides);
  const allowed = (perm: Permission) => effective[perm] === true;
  return {
    id: row.id,
    name: row.full_name || row.name || 'Staff Member',
    username: (row.username || '').toLowerCase(),
    email: row.email || '',
    role,
    active: Boolean(row.is_active ?? row.active ?? 1),
    avatar: row.avatar || undefined,
    permissions: effective,
    canEditPrice: allowed('edit_price'),
    canEditProduct: allowed('manage_products'),
    canGiveDiscount: allowed('give_discount'),
    canDeleteSale: allowed('delete_sale'),
    canViewProfit: allowed('view_profit'),
    canManageStock: allowed('manage_stock'),
    canManagePO: allowed('manage_po'),
    canViewRecords: allowed('view_records'),
    canEditSale: allowed('edit_sale'),
    canViewExpiry: allowed('view_expiry'),
    requirePinOnSale: raw.requirePinOnSale !== undefined
      ? Boolean(raw.requirePinOnSale)
      : (row.require_pin_on_sale !== undefined ? Boolean(row.require_pin_on_sale) : false),
    createdAt: row.created_at ? new Date(row.created_at) : new Date(),
    updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(),
  };
}

export const mapSqliteUser = mapRowToUser;

export async function createUser(input: CreateUserInput, _actor = 'system', _dev = 'PC-MAIN'): Promise<User> {
  const cleanUsername = input.username.trim().toLowerCase();
  if (!cleanUsername) throw new Error('Username is required.');
  if (!input.pin || input.pin.length < 4) throw new Error('Password/PIN must be at least 4 characters.');

  const existing = await localQueryOne(`SELECT 1 FROM staff_users WHERE username = ?;`, [cleanUsername]);
  if (existing) throw new Error(`User with username "${cleanUsername}" already exists.`);

  const { fullHash } = await hashPin(input.pin);
  const expiryVisible = input.permissions?.view_expiry ?? input.canViewExpiry;
  const row = await insertRow('staff_users', {
    username: cleanUsername,
    password_hash: fullHash,
    role: input.role,
    full_name: input.name.trim(),
    email: input.email?.trim() || null,
    avatar: input.avatar || null,
    is_active: 1,
    can_view_expiry: expiryVisible === false ? 0 : 1,
    require_pin_on_sale: input.requirePinOnSale ? 1 : 0,
    permissions: JSON.stringify(buildPermissions(input as Record<string, any>)),
  });
  return mapRowToUser(row);
}

export async function updateUser(id: string, updates: Partial<User>, _actor = 'system', _dev = 'PC-MAIN'): Promise<User> {
  const existing = await localQueryOne<any>(`SELECT * FROM staff_users WHERE id = ?;`, [id]);
  if (!existing) throw new Error(`User ${id} not found.`);
  const patch: Record<string, any> = {};
  if (updates.name !== undefined) patch.full_name = updates.name;
  if (updates.role !== undefined) patch.role = updates.role;
  if (updates.active !== undefined) patch.is_active = updates.active ? 1 : 0;
  if (updates.avatar !== undefined) patch.avatar = updates.avatar || null;
  if (updates.email !== undefined) patch.email = updates.email || null;
  if (updates.canViewExpiry !== undefined) patch.can_view_expiry = updates.canViewExpiry ? 1 : 0;
  else if (updates.permissions && typeof updates.permissions.view_expiry === 'boolean') {
    patch.can_view_expiry = updates.permissions.view_expiry ? 1 : 0;
  }
  if (updates.requirePinOnSale !== undefined) patch.require_pin_on_sale = updates.requirePinOnSale ? 1 : 0;

  // Merge any changed per-user privilege flags into the permissions JSON (persisted + synced).
  const incoming = buildPermissions(updates as Record<string, any>);
  if (Object.keys(incoming).length > 0) {
    const merged = { ...parsePermissions(existing.permissions), ...incoming };
    patch.permissions = JSON.stringify(merged);
  }

  if (Object.keys(patch).length > 0) await updateRow('staff_users', id, patch);
  return mapRowToUser({ ...existing, ...patch });
}

export async function updateUserRole(id: string, newRole: User['role']): Promise<User> {
  return updateUser(id, { role: newRole });
}

export async function setUserStatus(id: string, active: boolean): Promise<User> {
  await updateRow('staff_users', id, { is_active: active ? 1 : 0 });
  const row = await localQueryOne<any>(`SELECT * FROM staff_users WHERE id = ?;`, [id]);
  return mapRowToUser(row);
}

export async function resetUserPin(id: string, newPin: string): Promise<void> {
  if (!newPin || newPin.length < 4) throw new Error('New password/PIN must be at least 4 characters.');
  const { fullHash } = await hashPin(newPin);
  await updateRow('staff_users', id, { password_hash: fullHash });
}

export async function getAllUsers(): Promise<User[]> {
  try {
    const rows = await localQuery<any>(`SELECT * FROM staff_users ORDER BY role = 'admin' DESC, full_name ASC;`);
    return rows.map(mapRowToUser);
  } catch { return []; }
}

export async function getUserById(id: string): Promise<User | null> {
  try {
    const row = await localQueryOne<any>(`SELECT * FROM staff_users WHERE id = ?;`, [id]);
    return row ? mapRowToUser(row) : null;
  } catch { return null; }
}

export async function getActiveStaff(): Promise<User[]> {
  try {
    const rows = await localQuery<any>(`SELECT * FROM staff_users WHERE is_active = 1 ORDER BY role = 'admin' DESC, full_name ASC;`);
    return rows.map(mapRowToUser);
  } catch { return []; }
}
