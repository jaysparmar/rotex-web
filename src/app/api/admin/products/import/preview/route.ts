import { NextRequest, NextResponse } from "next/server";
import { apiGuard, requirePermission } from "@/lib/access";
import {
  analyzeVariableProductImport,
  estimatePendingDownloadLinks,
  type ImportGrid,
  type VariableImportMapping,
} from "@/lib/variable-product-import";
import type { DownloadImportGrid } from "@/lib/download-grid";

export async function POST(req: NextRequest) {
  const admin = await apiGuard(() => requirePermission("products"));
  if (admin instanceof NextResponse) return admin;

  const body = (await req.json()) as {
    grid: ImportGrid;
    richGrid?: DownloadImportGrid;
    mapping: VariableImportMapping;
  };
  const scope = { companyIds: admin.isSuper ? undefined : admin.companyIds };
  const plan = await analyzeVariableProductImport(body.grid, body.mapping, scope);
  const downloads =
    body.mapping.downloads && body.richGrid
      ? estimatePendingDownloadLinks(body.richGrid, body.mapping.downloads)
      : null;

  return NextResponse.json({ success: true, data: { ...plan.summary, downloads } });
}
