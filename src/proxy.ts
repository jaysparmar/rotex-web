import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { permissionForPath } from "@/lib/permissions";

type AccessCheck = { admin: boolean; allowed: boolean };

// The proxy bundle can't load the better-sqlite3 native addon, so admin
// permissions are resolved by /api/admin/access (forwarding the session cookie).
async function checkAccess(req: NextRequest, path: string): Promise<AccessCheck | null> {
  try {
    const url = new URL("/api/admin/access", req.nextUrl.origin);
    url.searchParams.set("path", path);
    const res = await fetch(url, {
      cache: "no-store",
      headers: { cookie: req.headers.get("cookie") ?? "" },
    });
    if (!res.ok) return null;
    return (await res.json()) as AccessCheck;
  } catch {
    return null;
  }
}

export default auth(async (req) => {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin")) {
    const isLoginPage = pathname === "/admin/login";

    if (!isLoginPage && !req.auth) {
      return NextResponse.redirect(new URL("/admin/login", req.nextUrl.origin));
    }

    if (isLoginPage && req.auth) {
      // Only bounce to the dashboard if the session still maps to a real admin;
      // otherwise show the login form (prevents a redirect loop on stale sessions).
      const access = await checkAccess(req, "/admin");
      if (access?.admin) return NextResponse.redirect(new URL("/admin", req.nextUrl.origin));
      return NextResponse.next();
    }

    // Page-level permission gate. Server actions (POST with a Next-Action header)
    // are skipped: every action enforces its own permission in src/lib/access.ts.
    if (req.auth && !isLoginPage && !req.headers.get("next-action")) {
      const required = permissionForPath(pathname);
      const access = await checkAccess(req, pathname);

      if (access && !access.admin) {
        // Session no longer maps to an admin (e.g. account deleted).
        return NextResponse.redirect(new URL("/admin/login", req.nextUrl.origin));
      }
      // Fail closed for restricted sections if the check itself failed.
      if ((access && !access.allowed) || (!access && required !== null)) {
        return NextResponse.redirect(new URL("/admin", req.nextUrl.origin));
      }
    }

    return NextResponse.next();
  }

  if (pathname === "/maintenance") return NextResponse.next();

  // Public pages go dark when maintenance mode is on; /admin stays reachable
  // above so it can always be switched back off. Routed through an API route
  // rather than prisma directly — the proxy's bundle can't load the
  // better-sqlite3 native addon.
  try {
    const res = await fetch(new URL("/api/maintenance-status", req.nextUrl.origin), { cache: "no-store" });
    const { enabled } = (await res.json()) as { enabled: boolean };
    if (enabled) return NextResponse.rewrite(new URL("/maintenance", req.nextUrl.origin));
  } catch {
    // If the check itself fails, fail open rather than taking the site down.
  }
});

export const config = {
  // Skips anything with a file extension (public/ assets, uploads, etc.) so
  // maintenance mode never rewrites the logo, images, downloads, and so on —
  // only actual page routes get swapped to the maintenance page.
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
