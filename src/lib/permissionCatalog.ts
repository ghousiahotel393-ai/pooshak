// ============================================================================
// PERMISSION CATALOG — grouped UI metadata for every Permission (single source)
// ----------------------------------------------------------------------------
// Labels/groups live here only. Keys MUST stay 1:1 with the `Permission` union
// in `permissions.ts` (verified by tests/permissions.test.mjs).
// ============================================================================

import type { Permission } from './permissions';

export interface PermissionDefinition {
  key: Permission;
  label: string;
}

export interface PermissionGroup {
  id: string;
  label: string;
  items: PermissionDefinition[];
}

export const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    id: 'navigation',
    label: 'Modules & Screens',
    items: [
      { key: 'view_pos', label: 'POS Terminal' },
      { key: 'view_dashboard', label: 'Dashboard' },
      { key: 'view_transactions', label: 'Sales & Transactions' },
      { key: 'view_inventory', label: 'Inventory (View)' },
      { key: 'view_customers', label: 'Customers' },
      { key: 'view_discounts', label: 'Discounts (View)' },
      { key: 'view_suppliers', label: 'Suppliers (View)' },
      { key: 'view_expenses', label: 'Expenses (View)' },
      { key: 'view_reports', label: 'Reports' },
      { key: 'view_users', label: 'Users' },
      { key: 'view_settings', label: 'Settings' },
    ],
  },
  {
    id: 'catalog',
    label: 'Products & Inventory',
    items: [
      { key: 'manage_products', label: 'Manage Products' },
      { key: 'manage_stock', label: 'Manage Stock' },
      { key: 'view_purchase_orders', label: 'Purchase Orders (View)' },
      { key: 'manage_po', label: 'Manage Purchase Orders' },
    ],
  },
  {
    id: 'sales',
    label: 'POS, Sales & Billing',
    items: [
      { key: 'edit_price', label: 'Price Override' },
      { key: 'give_discount', label: 'Issue Discounts' },
      { key: 'edit_sale', label: 'Edit Completed Sales' },
      { key: 'delete_sale', label: 'Delete / Void Sales' },
      { key: 'void_sale', label: 'Void Sale' },
      { key: 'refund_sale', label: 'Refund Sale' },
      { key: 'refund_unlimited', label: 'Unlimited Refunds' },
      { key: 'view_records', label: 'Transaction Records' },
      { key: 'view_profit', label: 'View Profit & Cost' },
      { key: 'export_database', label: 'Export Database' },
    ],
  },
  {
    id: 'customers',
    label: 'Customers & Credit',
    items: [
      { key: 'manage_customers', label: 'Manage Customers' },
      { key: 'receive_payment', label: 'Receive Payments' },
      { key: 'credit_sale', label: 'Credit (Udhar) Sales' },
      { key: 'view_customer_ledger', label: 'View Customer Ledger' },
      { key: 'adjust_ledger', label: 'Adjust Ledger' },
      { key: 'view_credit_report', label: 'Credit Report' },
    ],
  },
  {
    id: 'operations',
    label: 'Discounts, Expenses & Suppliers',
    items: [
      { key: 'manage_discounts', label: 'Manage Discounts' },
      { key: 'manage_expenses', label: 'Manage Expenses' },
      { key: 'manage_suppliers', label: 'Manage Suppliers' },
    ],
  },
  {
    id: 'admin',
    label: 'Administration',
    items: [
      { key: 'manage_users', label: 'Manage Users' },
      { key: 'manage_settings', label: 'Manage Settings' },
    ],
  },
  {
    id: 'compliance',
    label: 'Data & Compliance',
    items: [
      { key: 'view_expiry', label: 'View Expiry & Alerts' },
    ],
  },
];

export const ALL_PERMISSION_DEFINITIONS: PermissionDefinition[] = PERMISSION_GROUPS.flatMap(
  (group) => group.items
);

export const PERMISSION_LABELS: Record<string, string> = Object.fromEntries(
  ALL_PERMISSION_DEFINITIONS.map((item) => [item.key, item.label])
);
