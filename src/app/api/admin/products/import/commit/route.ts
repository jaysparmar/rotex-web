import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { apiGuard, requirePermission } from "@/lib/access";
import {
  analyzeVariableProductImport,
  applyVariableProductImportPlan,
  type ImportGrid,
  type VariableImportMapping,
} from "@/lib/variable-product-import";

export async function POST(req: NextRequest) {
  const admin = await apiGuard(() => requirePermission("products"));
  if (admin instanceof NextResponse) return admin;

  const body = (await req.json()) as { grid: ImportGrid; mapping: VariableImportMapping };
  const plan = await analyzeVariableProductImport(body.grid, body.mapping, {
    companyIds: admin.isSuper ? undefined : admin.companyIds,
  });
  const result = await applyVariableProductImportPlan(plan);
  revalidatePath("/admin/products");
  revalidatePath("/admin/attributes");
  return NextResponse.json({ success: true, data: { ...plan.summary, ...result } });
}
