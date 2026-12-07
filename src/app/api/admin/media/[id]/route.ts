import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiGuard, requireSuperadmin } from "@/lib/access";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // Media is shared across companies, so only superadmins may delete it.
  const guard = await apiGuard(requireSuperadmin);
  if (guard instanceof NextResponse) return guard;

  const { id } = await params;
  await prisma.mediaAsset.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
