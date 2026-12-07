import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { apiGuard, requirePermission } from "@/lib/access";
import {
  analyzeVariableProductImport,
  applyVariableProductImportPlan,
  deriveDownloadTargetColumns,
  type ImportGrid,
  type VariableImportMapping,
} from "@/lib/variable-product-import";
import { analyzeDownloadImport, applyDownloadImportPlan } from "@/lib/download-import";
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
  const result = await applyVariableProductImportPlan(plan);

  let downloadsResult: { createdCategoryCount: number; updatedTargetCount: number; addedEntryCount: number } | null =
    null;
  if (body.mapping.downloads && body.richGrid) {
    const targetColumns = deriveDownloadTargetColumns(body.mapping);
    if (targetColumns) {
      // Every Model Number this sheet references now exists (either reused or just created
      // above), so the existing, unmodified downloads pipeline can resolve every target.
      const downloadPlan = await analyzeDownloadImport(body.richGrid, {
        modelNumberColumn: targetColumns.modelNumberColumn,
        attributeColumns: targetColumns.attributeColumns,
        bannerRow: body.mapping.downloads.bannerRow,
        categories: body.mapping.downloads.categories,
      }, scope);
      downloadsResult = await applyDownloadImportPlan(downloadPlan);
    }
  }

  revalidatePath("/admin/products");
  revalidatePath("/admin/attributes");
  revalidatePath("/admin/download-categories");
  revalidatePath("/downloads");

  return NextResponse.json({
    success: true,
    data: { ...plan.summary, ...result, ...(downloadsResult ?? {}) },
  });
}
