import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { loadAdminById } from "@/lib/access";
import { can, permissionForPath } from "@/lib/permissions";

export default auth(async (req) => {
  const { pathname } = req.nextUrl;
  const isLoginPage = pathname === "/admin/login";

  if (pathname.startsWith("/admin") && !isLoginPage && !req.auth) {
    return NextResponse.redirect(new URL("/admin/login", req.nextUrl.origin));
  }

  if (isLoginPage && req.auth) {
    // Only bounce to the dashboard if the session still maps to a real admin;
    // otherwise show the login form (prevents a redirect loop on stale sessions).
    const userId = req.auth.user?.id;
    if (userId && (await loadAdminById(userId))) {
      return NextResponse.redirect(new URL("/admin", req.nextUrl.origin));
    }
    return;
  }

  // Page-level permission gate. Server actions (POST with a Next-Action header)
  // are skipped here: every action enforces its own permission in src/lib/access.ts.
  if (req.auth && !isLoginPage && !req.headers.get("next-action")) {
    const userId = req.auth.user?.id;
    const admin = userId ? await loadAdminById(userId) : null;
    if (!admin) {
      // Session no longer maps to an admin (e.g. account deleted): back to login.
      return NextResponse.redirect(new URL("/admin/login", req.nextUrl.origin));
    }
    if (admin.isSuper) return;

    const required = permissionForPath(pathname);
    if (required === null) return;

    const allowed = required !== "SUPERADMIN_ONLY" && can(admin, required);
    if (!allowed) {
      return NextResponse.redirect(new URL("/admin", req.nextUrl.origin));
    }
  }
});

export const config = {
  matcher: ["/admin/:path*"],
};
