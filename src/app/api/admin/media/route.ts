import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiGuard, getAdmin } from "@/lib/access";

export async function GET(req: NextRequest) {
  // Media is shared: any signed-in admin may browse/register it (editors pick images from it).
  const guard = await apiGuard(getAdmin);
  if (guard instanceof NextResponse) return guard;

  const type = req.nextUrl.searchParams.get("type");
  const assets = await prisma.mediaAsset.findMany({
    where: type ? { type } : undefined,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ success: true, data: assets });
}

export async function POST(req: NextRequest) {
  // Media is shared: any signed-in admin may browse/register it (editors pick images from it).
  const guard = await apiGuard(getAdmin);
  if (guard instanceof NextResponse) return guard;

  const body = await req.json();
  const { url, type, filename, alt } = body as { url?: string; type?: string; filename?: string; alt?: string };

  if (!url || !type || !filename) {
    return NextResponse.json({ success: false, error: { code: "BAD_REQUEST", message: "url, type, and filename are required" } }, { status: 400 });
  }

  const asset = await prisma.mediaAsset.create({
    data: { url, type, filename, alt: alt ?? null },
  });

  return NextResponse.json({ success: true, data: asset });
}
