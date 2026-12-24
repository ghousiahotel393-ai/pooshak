import { useUsersStore } from '../../stores';
import { useState, useEffect } from 'react';
import { User as UserType } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { usersService } from '../../lib/services';
import { sonner } from '../../lib/sonner';
import { legacyFlagsFromPermissions, resolvePermissions } from '../../lib/permissions';

export type UserRole = 'admin' | 'manager' | 'cashier' | 'salesman';

interface UseUserModalDataOptions {
  user?: UserType | null;
  currentUser?: UserType | null;
  onSuccess?: () => void;
  onClose: () => void;
  defaultRole?: UserRole;
}

function emptyForm(role: UserRole) {
  const permissions: Record<string, boolean> = resolvePermissions(role, {});
  return {
    username: '',
    name: '',
    email: '',
    pin: '',
    confirmPin: '',
    role,
    active: true,
    avatar: '',
    permissions,
    requirePinOnSale: false,
  };
}

export function useUserModalData(options: UseUserModalDataOptions) {
  const { user, onClose, onSuccess, defaultRole = 'cashier' } = options;
  const appCurrentUser = useUsersStore(s => s.currentUser);
  const appUsers = useUsersStore(s => s.users);
  const { refreshProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPin, setShowPin] = useState(false);

  const initialRole = defaultRole || 'cashier';
  const [formData, setFormData] = useState(() => emptyForm(initialRole));
  const [showMediaLibrary, setShowMediaLibrary] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        username: user.username,
        name: user.name,
        email: user.email || '',
        pin: '',
        confirmPin: '',
        role: user.role as UserRole,
        active: user.active,
        avatar: user.avatar || '',
        permissions: user.permissions ? { ...user.permissions } : resolvePermissions(user.role, {}),
        requirePinOnSale: user.requirePinOnSale ?? false,
      });
    } else {
      setFormData(emptyForm(defaultRole || 'cashier'));
    }
  }, [user, defaultRole]);

  const handleRoleChange = (newRole: UserRole) => {
    setFormData(prev => ({
      ...prev,
      role: newRole,
      permissions: resolvePermissions(newRole, {}),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const cleanUsername = formData.username.trim().toLowerCase();
      if (!cleanUsername) {
        sonner.error('Username is required');
        setLoading(false);
        return;
      }
      if (!formData.name.trim()) {
        sonner.error('Full Name is required');
        setLoading(false);
        return;
      }

      const permissionPayload = {
        permissions: formData.permissions,
        ...legacyFlagsFromPermissions(formData.permissions),
        canViewExpiry: formData.permissions.view_expiry === true,
        requirePinOnSale: formData.requirePinOnSale,
      };

      if (user) {
        // Update existing user
        const isOtherAdmin = user?.role === 'admin' && user?.id !== appCurrentUser?.id;
        if (formData.pin) {
          if (isOtherAdmin) {
            sonner.error('Security rule: You cannot modify the security PIN of another Administrator.');
            setLoading(false);
            return;
          }
          if (formData.pin.length < 4 || formData.pin.length > 64) {
            sonner.error('PIN/password must be between 4 and 64 characters');
            setLoading(false);
            return;
          }
          if (formData.pin !== formData.confirmPin) {
            sonner.error('PIN and Confirm PIN do not match');
            setLoading(false);
            return;
          }
          await usersService.changeUserPassword(user.id, formData.pin);
        }

        const updatePayload: Partial<UserType> = {
          name: formData.name.trim(),
          email: formData.email.trim(),
          role: formData.role,
          active: formData.active,
          avatar: formData.avatar || undefined,
          ...permissionPayload,
          requirePinOnSale: isOtherAdmin ? (user.requirePinOnSale ?? false) : formData.requirePinOnSale,
        };

        const updatedUser = await usersService.update(user.id, updatePayload);

        const currentActiveId = appCurrentUser?.id || localStorage.getItem('pos_active_user_id');
        if (user.id === currentActiveId) {
          useUsersStore.getState().setCurrentUser(updatedUser);
          await refreshProfile();
        }

        useUsersStore.getState().setUsers(appUsers.map(u => (u.id === user.id ? updatedUser : u)));
        sonner.success('User updated successfully');
      } else {
        // Create new user
        if (!formData.pin || formData.pin.length < 4 || formData.pin.length > 64) {
          sonner.error('PIN/password must be between 4 and 64 characters');
          setLoading(false);
          return;
        }
        if (formData.pin !== formData.confirmPin) {
          sonner.error('PIN and Confirm PIN do not match');
          setLoading(false);
          return;
        }

        const newUser = await usersService.create({
          username: cleanUsername,
          name: formData.name.trim(),
          email: formData.email.trim(),
          pin: formData.pin,
          role: formData.role,
          active: formData.active,
          avatar: formData.avatar || undefined,
          ...permissionPayload,
        });

        useUsersStore.getState().setUsers([...appUsers, newUser]);
        sonner.success('New operator created successfully');
      }

      onSuccess?.();
      onClose();
    } catch (error: any) {
      const msg = error?.message || 'Failed to save user';
      sonner.error(`Error saving user: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  return {
    appCurrentUser,
    appUsers,
    loading,
    formData,
    setFormData,
    showPin,
    setShowPin,
    pin: formData.pin,
    setPin: (val: string) => setFormData(prev => ({ ...prev, pin: val })),
    confirmPin: formData.confirmPin,
    setConfirmPin: (val: string) => setFormData(prev => ({ ...prev, confirmPin: val })),
    showMediaLibrary,
    setShowMediaLibrary,
    handleSubmit,
    handleChange,
    handleRoleChange,
  };
}
