import { NextRequest, NextResponse } from "next/server";
import { getAdminOrNull } from "@/lib/access";
import { can, permissionForPath } from "@/lib/permissions";

// Used by src/proxy.ts to gate admin pages. The proxy bundle can't load the
// better-sqlite3 native addon, so it asks this route instead of querying Prisma.
// The session cookie is forwarded by the proxy, so this answers for the caller.
export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") ?? "/admin";
  const admin = await getAdminOrNull();

  if (!admin) {
    return NextResponse.json({ admin: false, allowed: false }, { headers: { "Cache-Control": "no-store" } });
  }

  const required = permissionForPath(path);
  const allowed =
    admin.isSuper || required === null || (required !== "SUPERADMIN_ONLY" && can(admin, required));

  return NextResponse.json({ admin: true, allowed }, { headers: { "Cache-Control": "no-store" } });
}
