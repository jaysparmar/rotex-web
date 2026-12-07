// Single source of truth for admin permissions. Safe to import from client
// components, server code and the proxy (no server-only dependencies).
//
// SUPERADMIN implicitly holds every permission. COMPANY_ADMIN holds only the
// keys stored in AdminUser.permissions; the "company" group is additionally
// limited to the companies the user is assigned to.

export const ROLES = ["SUPERADMIN", "COMPANY_ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export type PermissionGroup = "pages" | "content" | "company";

export const PERMISSIONS = [
  // Page editors (global)
  { key: "home", label: "Home Page", href: "/admin/home", group: "pages" },
  { key: "about", label: "About Page", href: "/admin/about", group: "pages" },
  { key: "contact", label: "Contact Page", href: "/admin/contact", group: "pages" },
  { key: "channel-partner", label: "Channel Partner Page", href: "/admin/channel-partner", group: "pages" },
  { key: "career", label: "Career Page", href: "/admin/career", group: "pages" },
  { key: "supplier", label: "Supplier Page", href: "/admin/supplier", group: "pages" },
  { key: "partner-sales-tools", label: "Partner Sales Tools", href: "/admin/partner-sales-tools", group: "pages" },
  { key: "legal", label: "Legal Pages", href: "/admin/legal", group: "pages" },

  // Company-scoped
  { key: "media", label: "Media Library", href: "/admin/media", group: "company" },
  { key: "products", label: "Products", href: "/admin/products", group: "company" },
  {
    key: "categories",
    label: "Companies & Categories",
    href: "/admin/companies",
    extraPaths: ["/admin/categories"],
    group: "company",
  },

  // Global content
  { key: "awards", label: "Awards", href: "/admin/awards", group: "content" },
  { key: "attributes", label: "Attributes", href: "/admin/attributes", group: "content" },
  { key: "industries", label: "Industries", href: "/admin/industries", group: "content" },
  { key: "partners", label: "Partners", href: "/admin/partners", group: "content" },
  { key: "certifications", label: "Certifications", href: "/admin/certifications", group: "content" },
  { key: "countries", label: "Countries", href: "/admin/countries", group: "content" },
  { key: "job-postings", label: "Job Postings", href: "/admin/job-postings", group: "content" },
  { key: "job-applications", label: "Job Applications", href: "/admin/job-applications", group: "content" },
  { key: "downloads", label: "Downloads", href: "/admin/downloads", group: "content" },
  { key: "download-categories", label: "Download Categories", href: "/admin/download-categories", group: "content" },
  { key: "customer-stories", label: "Customer Stories", href: "/admin/customer-stories", group: "content" },
  { key: "resources", label: "Resources", href: "/admin/resources", group: "content" },
  { key: "enquiries", label: "Enquiries", href: "/admin/enquiries", group: "content" },
  { key: "forms", label: "Form Fields", href: "/admin/forms", group: "content" },
  // Server-side import folder: shared across companies (rename/delete files).
  { key: "import-files", label: "Import Files", href: "/admin/import-files", group: "content" },
  { key: "global-config", label: "Global Config", href: "/admin/global", group: "content" },
  { key: "seo", label: "SEO Settings", href: "/admin/seo", group: "content" },
] as const satisfies readonly {
  key: string;
  label: string;
  href: string;
  /** Other admin paths covered by the same permission. */
  extraPaths?: readonly string[];
  group: PermissionGroup;
}[];

export type Permission = (typeof PERMISSIONS)[number]["key"];

export const PERMISSION_KEYS = PERMISSIONS.map((p) => p.key) as Permission[];

export const DEFAULT_COMPANY_ADMIN_PERMISSIONS: Permission[] = ["products", "categories", "media"];

export function isPermission(value: string): value is Permission {
  return (PERMISSION_KEYS as string[]).includes(value);
}

/** Parse the JSON string stored in AdminUser.permissions, dropping unknown keys. */
export function parsePermissions(raw: string | null | undefined): Permission[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is Permission => typeof v === "string" && isPermission(v));
  } catch {
    return [];
  }
}

/**
 * What is needed to open an admin path:
 * - `null`: any signed-in admin (dashboard, profile)
 * - a permission key
 * - `"SUPERADMIN_ONLY"`: sections not in the registry (safe default)
 */
export function permissionForPath(pathname: string): Permission | null | "SUPERADMIN_ONLY" {
  if (pathname === "/admin" || pathname === "/admin/") return null;
  if (pathname.startsWith("/admin/profile") || pathname.startsWith("/admin/login")) return null;
  const under = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  const match = PERMISSIONS.find(
    (p) => under(p.href) || ("extraPaths" in p && p.extraPaths.some(under)),
  );
  return match ? match.key : "SUPERADMIN_ONLY";
}

/** Pure check usable on client and server. */
export function can(
  user: { isSuper: boolean; permissions: readonly string[] },
  permission: Permission,
): boolean {
  return user.isSuper || user.permissions.includes(permission);
}
