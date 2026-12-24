import React from 'react';
import { KeyRound, RotateCcw } from 'lucide-react';
import { ToggleSwitch } from '../../shared/ui';
import { PERMISSION_GROUPS } from '../../lib/permissionCatalog';
import { resolvePermissions } from '../../lib/permissions';

interface UserPermissionsGridProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  isOtherAdmin: boolean;
}

export function UserPermissionsGrid({ formData, setFormData, isOtherAdmin }: UserPermissionsGridProps) {
  const permissions: Record<string, boolean> =
    formData.permissions || resolvePermissions(formData.role, {});

  const togglePermission = (key: string, checked: boolean) => {
    setFormData((prev: any) => ({
      ...prev,
      permissions: {
        ...(prev.permissions || resolvePermissions(prev.role, {})),
        [key]: checked,
      },
    }));
  };

  const resetToRoleDefaults = () => {
    setFormData((prev: any) => ({
      ...prev,
      permissions: resolvePermissions(prev.role, {}),
    }));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-[12px] font-bold text-neutral-800 dark:text-neutral-200 uppercase tracking-wider">
          Permissions
        </div>
        <button
          type="button"
          onClick={resetToRoleDefaults}
          className="h-7 px-2 inline-flex items-center gap-1.5 rounded border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-black/30 text-[11.5px] font-medium text-neutral-700 dark:text-neutral-200 hover:border-primary hover:text-primary transition-colors"
        >
          <RotateCcw className="h-3 w-3" />
          Reset to Role Defaults
        </button>
      </div>

      {PERMISSION_GROUPS.map((group) => (
        <div key={group.id} className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            {group.label}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {group.items.map((perm) => {
              const allowed = permissions[perm.key] === true;
              return (
                <div
                  key={perm.key}
                  className="h-8 px-3 flex items-center justify-between bg-white dark:bg-surface border border-neutral-300 dark:border-white/[0.12] rounded"
                >
                  <span className="text-[12.5px] font-medium text-neutral-800 dark:text-neutral-200">
                    {perm.label}
                  </span>
                  <ToggleSwitch
                    checked={allowed}
                    onChange={(checked) => togglePermission(perm.key, checked)}
                    size="sm"
                  />
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Separate gate (not a module permission) */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Checkout Security
        </div>
        <div className="h-8 px-3 flex items-center justify-between bg-white dark:bg-surface border border-neutral-300 dark:border-white/[0.12] rounded">
          <div className="flex items-center gap-2">
            <KeyRound className="h-3.5 w-3.5 text-neutral-500" />
            <span className="text-[12.5px] font-medium text-neutral-800 dark:text-neutral-200">
              Require PIN on Sale Save
            </span>
          </div>
          <ToggleSwitch
            checked={Boolean(formData.requirePinOnSale)}
            onChange={(checked) => setFormData((prev: any) => ({ ...prev, requirePinOnSale: checked }))}
            disabled={isOtherAdmin}
            size="sm"
          />
        </div>
      </div>
    </div>
  );
}
