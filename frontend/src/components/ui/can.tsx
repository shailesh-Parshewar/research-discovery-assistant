"use client";

import { hasPermission, type Permission } from "@/utils/rbac";
import type { ReactNode } from "react";

export type CanProps = {
  role: string | null | undefined;
  perform: Permission | readonly Permission[];
  fallback?: ReactNode;
  children: ReactNode;
};

/**
 * Renders `children` only when `role` grants the `perform` permission(s).
 */
export function Can({
  role,
  perform,
  fallback = null,
  children,
}: CanProps) {
  if (!hasPermission(role, perform)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}
