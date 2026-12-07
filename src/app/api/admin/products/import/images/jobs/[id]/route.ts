import { NextResponse } from "next/server";
import { apiGuard, requirePermission } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { ensureImageJobRunning, toImageJobDTO } from "@/lib/image-import-job";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await apiGuard(() => requirePermission("products"));
  if (guard instanceof NextResponse) return guard;

  const { id } = await params;
  const job = await prisma.imageImportJob.findUnique({ where: { id } });
  if (!job) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Image job not found" } }, { status: 404 });
  }

  ensureImageJobRunning(job);
  return NextResponse.json({ success: true, data: toImageJobDTO(job) });
}
