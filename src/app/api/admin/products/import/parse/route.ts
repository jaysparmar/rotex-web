import { NextRequest, NextResponse } from "next/server";
import { apiGuard, requirePermission } from "@/lib/access";
import { parseDownloadsHtml } from "@/lib/download-html-parser";

const MAX_SIZE_MB = 20;
const MAX_SIZE = MAX_SIZE_MB * 1024 * 1024;

export async function POST(req: NextRequest) {
  const guard = await apiGuard(() => requirePermission("products"));
  if (guard instanceof NextResponse) return guard;

  const formData = await req.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { success: false, error: { code: "BAD_REQUEST", message: "No file provided" } },
      { status: 400 }
    );
  }

  if (!/\.html?$/i.test(file.name)) {
    return NextResponse.json(
      { success: false, error: { code: "BAD_REQUEST", message: "File must be .html or .htm" } },
      { status: 400 }
    );
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json(
      { success: false, error: { code: "TOO_LARGE", message: `File exceeds ${MAX_SIZE_MB}MB limit` } },
      { status: 400 }
    );
  }

  const html = await file.text();
  const richGrid = parseDownloadsHtml(html);
  const grid = richGrid.map((row) => row.map((cell) => cell?.text ?? ""));

  return NextResponse.json({ success: true, data: { grid, richGrid } });
}
