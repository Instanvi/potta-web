'use client';

import React, { useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useAuthContextStore } from '@/store/use-auth-context-store';
import { hasAnyPermission } from '@/lib/permissions';
import { TableSkeleton } from '@/components/ui/loaders';
import { hasAdminRole } from '@/lib/org-admin';

interface CanProps {
  /** e.g. resource="Invoice" action="create"; with several actions, any one grants access. */
  resource: string;
  action: string | string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
  /** Shown until the permissions are known, when there is a `fallback`. A table by default. */
  loading?: React.ReactNode;
}

/** Renders children only when the user holds the permission (org admins always pass). */
export function Can({ resource, action, children, fallback = null, loading }: CanProps) {
  const { canAccess, isReady } = useCan();
  if (canAccess(resource, action)) return <>{children}</>;
  // Until permissions are known, "no access" would only flash by.
  if (!isReady) return fallback ? <>{loading ?? <TableSkeleton rows={10} />}</> : null;
  return <>{fallback}</>;
}

export function useCan() {
  const { data: session } = useSession();
  const permissions = useAuthContextStore((s) => s.permissions);
  const roleNames = useAuthContextStore((s) => s.roleNames);
  const sessionReady = useAuthContextStore((s) => s.sessionReady);
  const user = session?.user;

  const canAccess = useCallback(
    (resource: string, action: string | string[]): boolean => {
      if (!user) return false;
      if (hasAdminRole(user.role, roleNames)) return true;
      return hasAnyPermission(permissions, resource, Array.isArray(action) ? action : [action]);
    },
    [user, roleNames, permissions],
  );

  const canAccessAll = useCallback(
    (resource: string, actions: string[]): boolean => {
      if (!user) return false;
      if (hasAdminRole(user.role, roleNames)) return true;
      const allowed = permissions[resource];
      return !!allowed && actions.every((a) => allowed.includes(a));
    },
    [user, roleNames, permissions],
  );

  return { canAccess, canAccessAll, user, permissions, isReady: !!user && sessionReady };
}
