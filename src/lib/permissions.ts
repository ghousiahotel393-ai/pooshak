// ============================================================================
// PERMISSIONS — SINGLE SOURCE OF TRUTH for authorization (MASTER §2.1.2)
// ----------------------------------------------------------------------------
// Every route guard (RequireAccess) and every fine-grained UI flag
// (edit price / give discount / delete sale / refund / etc.) is DERIVED from
// this map. There is no second, scattered permission definition anywhere.
//
// Enforcement is two-layer:
//   1. APP layer  -> RequireAccess() + boolean flags (UX, instant feedback)
//   2. SERVER layer -> RPC role guards + RLS on settings/users (MASTER §2.1.4)
// The app layer can be bypassed; the server layer cannot.
// ============================================================================

export type Role = 'admin' | 'manager' | 'cashier' | 'salesman';

export const ROLES: Role[] = ['admin', 'manager', 'cashier', 'salesman'];

export type Permission =
  | 'view_pos'
  | 'view_dashboard'
  | 'view_transactions'
  | 'view_reports'
  | 'view_inventory'
  | 'manage_products'
  | 'manage_stock'
  | 'view_suppliers'
  | 'manage_suppliers'
  | 'view_purchase_orders'
  | 'manage_po'
  | 'view_expenses'
  | 'manage_expenses'
  | 'view_discounts'
  | 'manage_discounts'
  | 'view_customers'
  | 'manage_customers'
  | 'view_settings'
  | 'manage_settings'
  | 'view_users'
  | 'manage_users'
  | 'edit_price'
  | 'edit_sale'
  | 'give_discount'
  | 'delete_sale'
  | 'refund_sale'
  | 'refund_unlimited'
  | 'void_sale'
  | 'export_database'
  | 'view_profit'
  | 'view_records'
  | 'credit_sale'         // create a credit/udhar sale
  | 'receive_payment'     // receive customer payment against balance
  | 'view_customer_ledger'// view full ledger history per customer
  | 'adjust_ledger'       // manual ledger adjustment (Admin/Manager only)
  | 'view_credit_report' // outstanding customers report
  | 'view_expiry';       // view expiry dates & expiry alerts

// Role -> action -> allowed. `true` everywhere for admin.
export const PERMISSIONS: Record<Role, Record<Permission, boolean>> = {
  admin: {
    view_pos: true,
    view_dashboard: true,
    view_transactions: true,
    view_reports: true,
    view_inventory: true,
    manage_products: true,
    manage_stock: true,
    view_suppliers: true,
    manage_suppliers: true,
    view_purchase_orders: true,
    manage_po: true,
    view_expenses: true,
    manage_expenses: true,
    view_discounts: true,
    manage_discounts: true,
    view_customers: true,
    manage_customers: true,
    view_settings: true,
    manage_settings: true,
    view_users: true,
    manage_users: true,
    edit_price: true,
    edit_sale: true,
    give_discount: true,
    delete_sale: true,
    refund_sale: true,
    refund_unlimited: true,
    void_sale: true,
    export_database: true,
    view_profit: true,
    view_records: true,
    credit_sale: true,
    receive_payment: true,
    view_customer_ledger: true,
    adjust_ledger: true,
    view_credit_report: true,
    view_expiry: true,
  },
  manager: {
    view_pos: true,
    view_dashboard: true,
    view_transactions: true,
    view_reports: true,
    view_inventory: true,
    manage_products: true,
    manage_stock: true,
    view_suppliers: true,
    manage_suppliers: true,
    view_purchase_orders: true,
    manage_po: true,
    view_expenses: true,
    manage_expenses: true,
    view_discounts: true,
    manage_discounts: true,
    view_customers: true,
    manage_customers: true,
    view_settings: false, // System Settings = admin only (RBAC matrix)
    manage_settings: false,
    view_users: false, // User management = admin only (RBAC matrix)
    manage_users: false,
    edit_price: true,
    edit_sale: true,
    give_discount: true,
    delete_sale: true, // UI allowed; server requires ADMIN token → supervisor override
    refund_sale: true,
    refund_unlimited: false, // refunds above threshold need admin approval
    void_sale: true,
    export_database: false, // DB export/backup is owner (admin) only
    view_profit: true,
    view_records: true,
    credit_sale: true,
    receive_payment: true,
    view_customer_ledger: true,
    adjust_ledger: true,   // managers can adjust
    view_credit_report: true,
    view_expiry: true,
  },
  cashier: {
    view_pos: true,
    view_dashboard: false, // financial overview banned
    view_transactions: true, // needed to find past sales for returns/refunds
    view_reports: false, // financial/profit reports banned
    view_inventory: true, // READ-ONLY browse (no manage actions; matrix ⚠️ View)
    manage_products: false,
    manage_stock: false,
    view_suppliers: false,
    manage_suppliers: false,
    view_purchase_orders: false,
    manage_po: false,
    view_expenses: false, // expenses = admin/manager only
    manage_expenses: false,
    view_discounts: true,
    manage_discounts: false,
    view_customers: true, // customers + customer payments allowed
    manage_customers: false,
    view_settings: false,
    manage_settings: false,
    view_users: false,
    manage_users: false,
    edit_price: false,
    edit_sale: false,
    give_discount: true,
    delete_sale: false, // server-guarded: ADMIN only (supervisor override in UI)
    refund_sale: true, // limited: server rejects refunds above approval threshold
    refund_unlimited: false,
    void_sale: false,
    export_database: false,
    view_profit: false,
    view_records: true,
    credit_sale: true,     // controlled by app_settings.cashierCanCredit at runtime
    receive_payment: true, // cashier CAN receive payment
    view_customer_ledger: true,
    adjust_ledger: false,  // adjustment = admin/manager only
    view_credit_report: false,
    view_expiry: true,
  },
  salesman: {
    view_pos: true,
    view_dashboard: true,
    view_transactions: false,
    view_reports: false,
    view_inventory: false,
    manage_products: false,
    manage_stock: false,
    view_suppliers: false,
    manage_suppliers: false,
    view_purchase_orders: false,
    manage_po: false,
    view_expenses: false,
    manage_expenses: false,
    view_discounts: false,
    manage_discounts: false,
    view_customers: true,
    manage_customers: false,
    view_settings: false,
    manage_settings: false,
    view_users: false,
    manage_users: false,
    edit_price: false,
    edit_sale: false,
    give_discount: true,
    delete_sale: false,
    refund_sale: false, // server-guarded: cashier+ only, salesman excluded
    refund_unlimited: false,
    void_sale: false,
    export_database: false,
    view_profit: false,
    view_records: false,
    credit_sale: false,
    receive_payment: false,
    view_customer_ledger: false,
    adjust_ledger: false,
    view_credit_report: false,
    view_expiry: false,
  },
};

// ── Per-user permission overrides ──────────────────────────────────────────
// Every Permission above can be overridden per user (any role) in
// staff_users.permissions. Resolution order: explicit override → role default.
// Unknown role / unknown permission => DENY (fail-closed).

export type PermissionOverrides = Partial<Record<Permission, boolean>>;

export type PermissionPrincipal =
  | string
  | { role?: string | null; permissions?: Record<string, any> | null }
  | null
  | undefined;

/** Legacy camelCase privilege flags persisted alongside the new permission keys. */
export const LEGACY_FLAG_TO_PERMISSION: Record<string, Permission> = {
  canEditPrice: 'edit_price',
  canEditProduct: 'manage_products',
  canGiveDiscount: 'give_discount',
  canDeleteSale: 'delete_sale',
  canViewProfit: 'view_profit',
  canManageStock: 'manage_stock',
  canManagePO: 'manage_po',
  canViewRecords: 'view_records',
  canEditSale: 'edit_sale',
  canViewExpiry: 'view_expiry',
};

export const ALL_PERMISSIONS = Object.keys(PERMISSIONS.admin) as Permission[];

/** Role defaults as a fresh map (all false for an unknown role). */
export function roleDefaultPermissions(role: string | undefined | null): Record<Permission, boolean> {
  const defaults = PERMISSIONS[role as Role];
  if (!defaults) {
    return Object.fromEntries(ALL_PERMISSIONS.map((p) => [p, false])) as Record<Permission, boolean>;
  }
  return { ...defaults };
}

/**
 * Effective permissions = role defaults overridden by explicit per-user values.
 * Accepts both the unified Permission keys and legacy camelCase flag aliases so
 * previously-saved staff_users.permissions rows keep working without migration.
 */
export function resolvePermissions(
  role: string | undefined | null,
  overrides?: Record<string, any> | null
): Record<Permission, boolean> {
  const effective = roleDefaultPermissions(role);
  if (!overrides || typeof overrides !== 'object') return effective;
  for (const key of ALL_PERMISSIONS) {
    if (typeof overrides[key] === 'boolean') effective[key] = overrides[key];
  }
  for (const [legacyKey, permKey] of Object.entries(LEGACY_FLAG_TO_PERMISSION)) {
    if (typeof overrides[permKey] !== 'boolean' && typeof overrides[legacyKey] === 'boolean') {
      effective[permKey] = overrides[legacyKey];
    }
  }
  return effective;
}

/** Derive the legacy camelCase flags from an effective Permission map. */
export function legacyFlagsFromPermissions(
  permissions: Record<string, boolean>
): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const [legacyKey, permKey] of Object.entries(LEGACY_FLAG_TO_PERMISSION)) {
    out[legacyKey] = permissions[permKey] === true;
  }
  return out;
}

export function isPermission(value: any): value is Permission {
  return typeof value === 'string' && (ALL_PERMISSIONS as string[]).includes(value);
}

/**
 * Authoritative check. Accepts either a role string (legacy call sites) or a
 * user object carrying its effective `permissions` map. Unknown/empty => DENY.
 */
export function can(principal: PermissionPrincipal, action: Permission): boolean {
  if (!principal) return false;
  if (typeof principal === 'string') {
    const defaults = PERMISSIONS[principal as Role];
    return defaults ? defaults[action] === true : false;
  }
  const map = principal.permissions && typeof principal.permissions === 'object'
    ? principal.permissions
    : null;
  if (map) {
    if (typeof map[action] === 'boolean') return map[action];
    for (const [legacyKey, permKey] of Object.entries(LEGACY_FLAG_TO_PERMISSION)) {
      if (permKey === action && typeof map[legacyKey] === 'boolean') return map[legacyKey];
    }
  }
  const defaults = PERMISSIONS[principal.role as Role];
  return defaults ? defaults[action] === true : false;
}

export function isRole(value: any): value is Role {
  return typeof value === 'string' && (ROLES as string[]).includes(value);
}
