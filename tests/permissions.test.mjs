/**
 * PERMISSIONS — unified per-user permission model guard.
 *
 * Verifies:
 *   1. The permission catalog covers every Permission exactly once (single source UI).
 *   2. resolvePermissions merges role defaults with per-user overrides.
 *   3. `can()` accepts a full user object (override wins) and legacy role strings.
 *   4. Legacy camelCase flag aliases are honoured for old persisted rows.
 *   5. Unknown role / unknown permission => DENY (fail-closed).
 *   6. Any role (including admin) can have a permission explicitly toggled off/on.
 *
 * Run: npx tsx tests/permissions.test.mjs   (or: npm test)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ALL_PERMISSIONS,
  PERMISSIONS,
  can,
  resolvePermissions,
  roleDefaultPermissions,
} from '../src/lib/permissions.ts';
import {
  ALL_PERMISSION_DEFINITIONS,
  PERMISSION_GROUPS,
} from '../src/lib/permissionCatalog.ts';

// 1. Catalog completeness + uniqueness
{
  const catalogKeys = ALL_PERMISSION_DEFINITIONS.map((d) => d.key);
  assert.equal(new Set(catalogKeys).size, catalogKeys.length, 'catalog has duplicate keys');
  for (const key of ALL_PERMISSIONS) {
    assert.ok(catalogKeys.includes(key), `catalog missing permission: ${key}`);
  }
  for (const key of catalogKeys) {
    assert.ok(ALL_PERMISSIONS.includes(key), `catalog has unknown permission: ${key}`);
  }
  assert.equal(
    PERMISSION_GROUPS.flatMap((g) => g.items).length,
    ALL_PERMISSION_DEFINITIONS.length,
    'groups and flat catalog out of sync'
  );
}

// 2. Role defaults
{
  assert.deepEqual(Object.keys(PERMISSIONS.admin).sort(), [...ALL_PERMISSIONS].sort());
  for (const role of ['admin', 'manager', 'cashier', 'salesman']) {
    assert.deepEqual(
      Object.keys(roleDefaultPermissions(role)).sort(),
      [...ALL_PERMISSIONS].sort(),
      `${role} defaults incomplete`
    );
  }
  const unknown = roleDefaultPermissions('ghost');
  assert.ok(ALL_PERMISSIONS.every((k) => unknown[k] === false), 'unknown role must default deny');
}

// 3. Override wins for every role, including admin
{
  const cashierViewInventory = resolvePermissions('cashier', { view_inventory: false });
  assert.equal(cashierViewInventory.view_inventory, false);
  assert.equal(cashierViewInventory.manage_stock, false);

  const cashierManage = resolvePermissions('cashier', { manage_stock: true, view_reports: true });
  assert.equal(cashierManage.manage_stock, true);
  assert.equal(cashierManage.view_reports, true);

  const adminLocked = resolvePermissions('admin', { delete_sale: false });
  assert.equal(adminLocked.delete_sale, false);
  assert.equal(adminLocked.manage_users, true);

  const user = { role: 'cashier', permissions: cashierManage };
  assert.equal(can(user, 'manage_stock'), true);
  assert.equal(can(user, 'view_reports'), true);
  assert.equal(can(user, 'manage_users'), false);
  assert.equal(can({ role: 'admin', permissions: adminLocked }, 'delete_sale'), false);
}

// 4. Legacy camelCase persisted aliases (backward compatibility)
{
  const resolved = resolvePermissions('cashier', { canEditPrice: true, canViewExpiry: false });
  assert.equal(resolved.edit_price, true);
  assert.equal(resolved.view_expiry, false);
  const user = { role: 'cashier', permissions: { canEditPrice: true, canViewExpiry: false } };
  assert.equal(can(user, 'edit_price'), true);
  assert.equal(can(user, 'view_expiry'), false);
}

// 5. Fail-closed
{
  assert.equal(can(null, 'view_pos'), false);
  assert.equal(can(undefined, 'view_pos'), false);
  assert.equal(can('ghost', 'view_pos'), false);
  assert.equal(can('cashier', 'not_a_real_permission'), false);
  assert.equal(can({ role: 'cashier' }, 'manage_users'), false);
  assert.equal(can({ role: 'cashier', permissions: {} }, 'view_pos'), true);
}

// 6. Guard: UI + wiring stay on the unified permission system
{
  const grid = fs.readFileSync('src/components/users/UserPermissionsGrid.tsx', 'utf8');
  assert.ok(grid.includes('PERMISSION_GROUPS'), 'UserPermissionsGrid must render the full catalog');
  assert.ok(grid.includes('resolvePermissions'), 'UserPermissionsGrid must reset to role defaults');

  const repo = fs.readFileSync('src/lib/services/users/userRepository.ts', 'utf8');
  assert.ok(repo.includes('resolvePermissions'), 'userRepository must resolve effective permissions');
  assert.ok(repo.includes('ALL_PERMISSIONS'), 'userRepository must persist all permissions');

  const routes = fs.readFileSync('src/appRoutes.tsx', 'utf8');
  assert.ok(routes.includes('can(user, action)'), 'route guard must pass the full user object');

  const modal = fs.readFileSync('src/components/users/useUserModalData.ts', 'utf8');
  assert.ok(modal.includes('permissions'), 'user modal must submit the unified permissions map');
}

console.log('permissions.test.mjs — all assertions passed');
