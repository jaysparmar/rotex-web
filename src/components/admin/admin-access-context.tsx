"use client";

import { createContext, useContext, type ReactNode } from "react";
import { can, permissionForPath } from "@/lib/permissions";

export type AdminAccess = { isSuper: boolean; permissions: string[] };

// Default (no provider) = no restrictions, so the UI never hides things by accident.
// Real enforcement happens server-side in src/lib/access.ts; this only tidies the nav.
const AdminAccessContext = createContext<AdminAccess>({ isSuper: true, permissions: [] });

export function AdminAccessProvider({ value, children }: { value: AdminAccess; children: ReactNode }) {
  return <AdminAccessContext.Provider value={value}>{children}</AdminAccessContext.Provider>;
}

export function useAdminAccess(): AdminAccess {
  return useContext(AdminAccessContext);
}

/** Whether a nav link should be shown to the current admin. */
export function canSeeHref(access: AdminAccess, href: string): boolean {
  if (access.isSuper) return true;
  const required = permissionForPath(href);
  if (required === null) return true;
  if (required === "SUPERADMIN_ONLY") return false;
  return can(access, required);
}
