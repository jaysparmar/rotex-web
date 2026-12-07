// Server-side access control for the admin panel.
//
// Every server action and admin API route must call one of these helpers.
// Permissions and company assignments are always read from the database (not
// the JWT), so changes made with `npm run admin:user` apply on the next request.

import { cache } from "react";
import { NextResponse } from "next/server";
import { notFound } from "next/navigation";
import type { Prisma } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { can, parsePermissions, type Permission } from "@/lib/permissions";

export type AdminContext = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  isSuper: boolean;
  permissions: Permission[];
  /** Assigned company ids. Empty for superadmins, who see every company. */
  companyIds: string[];
};

export class AccessError extends Error {
  constructor(
    public readonly code: "UNAUTHORIZED" | "FORBIDDEN",
    message: string,
  ) {
    super(message);
    this.name = "AccessError";
  }
}

export async function loadAdminById(id: string): Promise<AdminContext | null> {
  const user = await prisma.adminUser.findUnique({
    where: { id },
    include: { companies: { select: { companyId: true } } },
  });
  if (!user) return null;
  const isSuper = user.role === "SUPERADMIN";
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    isSuper,
    permissions: parsePermissions(user.permissions),
    companyIds: user.companies.map((c) => c.companyId),
  };
}

/** The signed-in admin, or null. Cached per request. */
export const getAdminOrNull = cache(async (): Promise<AdminContext | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  return loadAdminById(id);
});

/** The signed-in admin. Throws AccessError("UNAUTHORIZED") when signed out. */
export async function getAdmin(): Promise<AdminContext> {
  const admin = await getAdminOrNull();
  if (!admin) throw new AccessError("UNAUTHORIZED", "Sign in required");
  return admin;
}

export function hasPermission(admin: AdminContext, permission: Permission): boolean {
  return can(admin, permission);
}

export function canAccessCompany(admin: AdminContext, companyId: string): boolean {
  return admin.isSuper || admin.companyIds.includes(companyId);
}

/** Throws unless the signed-in admin holds `permission` (superadmins always do). */
export async function requirePermission(permission: Permission): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!hasPermission(admin, permission)) {
    throw new AccessError("FORBIDDEN", `Missing permission: ${permission}`);
  }
  return admin;
}

/** Throws unless the signed-in admin holds at least one of `permissions`. */
export async function requireAnyPermission(permissions: Permission[]): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!permissions.some((p) => hasPermission(admin, p))) {
    throw new AccessError("FORBIDDEN", "Not allowed");
  }
  return admin;
}

export async function requireSuperadmin(): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin.isSuper) throw new AccessError("FORBIDDEN", "Superadmin only");
  return admin;
}

export function assertCompanyAccess(admin: AdminContext, companyId: string): void {
  if (!canAccessCompany(admin, companyId)) {
    throw new AccessError("FORBIDDEN", "No access to this company");
  }
}

/** Prisma `where` fragment limiting rows with a `companyId` column to the admin's companies. */
export function companyScope(admin: AdminContext): { companyId?: { in: string[] } } {
  return admin.isSuper ? {} : { companyId: { in: admin.companyIds } };
}

/** Prisma `where` fragment for the Company table itself. */
export function companyIdScope(admin: AdminContext): Prisma.CompanyWhereInput {
  return admin.isSuper ? {} : { id: { in: admin.companyIds } };
}

// --- Ownership resolvers -----------------------------------------------------

export async function assertProductAccess(admin: AdminContext, productId: string): Promise<void> {
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { companyId: true } });
  if (!product) throw new AccessError("FORBIDDEN", "Product not found");
  assertCompanyAccess(admin, product.companyId);
}

export async function assertVariantAccess(admin: AdminContext, variantId: string): Promise<void> {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: { product: { select: { companyId: true } } },
  });
  if (!variant) throw new AccessError("FORBIDDEN", "Variant not found");
  assertCompanyAccess(admin, variant.product.companyId);
}

export async function assertCategoryAccess(admin: AdminContext, categoryId: string): Promise<string> {
  const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { companyId: true } });
  if (!category) throw new AccessError("FORBIDDEN", "Category not found");
  assertCompanyAccess(admin, category.companyId);
  return category.companyId;
}

export async function assertSubCategoryAccess(admin: AdminContext, subCategoryId: string): Promise<void> {
  const sub = await prisma.subCategory.findUnique({
    where: { id: subCategoryId },
    select: { category: { select: { companyId: true } } },
  });
  if (!sub) throw new AccessError("FORBIDDEN", "Sub-category not found");
  assertCompanyAccess(admin, sub.category.companyId);
}

// --- Page helpers (server components) -----------------------------------------

/** For pages: 404 instead of leaking that a record from another company exists. */
export async function pageCompanyGuard(companyId: string): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!canAccessCompany(admin, companyId)) notFound();
  return admin;
}

// --- API route helper ---------------------------------------------------------

/**
 * Run an access check inside an API route. Returns the admin, or a JSON error
 * response in the project's `{ success, error: { code, message } }` format.
 *
 *   const guard = await apiGuard(() => requirePermission("media"));
 *   if (guard instanceof NextResponse) return guard;
 */
export async function apiGuard(
  check: () => Promise<AdminContext>,
): Promise<AdminContext | NextResponse> {
  try {
    return await check();
  } catch (err) {
    if (err instanceof AccessError) {
      return NextResponse.json(
        { success: false, error: { code: err.code, message: err.message } },
        { status: err.code === "UNAUTHORIZED" ? 401 : 403 },
      );
    }
    throw err;
  }
}
