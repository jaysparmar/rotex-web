"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/access";
import { isSafePopupLink } from "@/lib/popup";

const popupSchema = z.object({
  id: z.string().min(1),
  enabled: z.boolean(),
  name: z.string().trim(),
  image: z.object({ src: z.string().trim(), alt: z.string().trim() }),
  link: z.string().trim().refine(isSafePopupLink, "Link must start with /, http://, https://, mailto: or tel:"),
  newTab: z.boolean(),
  pages: z.array(z.string()),
  customPaths: z.string(),
  frequency: z.enum(["session", "always"]),
});

/** Returns the problem as a message: thrown errors are redacted in production. */
export async function savePopups(input: PrismaJson.SitePopupData[]): Promise<{ error?: string }> {
  await requirePermission("global-config");
  const parsed = z.array(popupSchema).safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const record = await prisma.globalConfig.findUniqueOrThrow({ where: { id: "global" } });
  const current = record.data as PrismaJson.GlobalConfigData;
  await prisma.globalConfig.update({
    where: { id: "global" },
    data: { data: { ...current, popups: parsed.data } },
  });

  revalidatePath("/", "layout");
  return {};
}
