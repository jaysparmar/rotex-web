"use server";

import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/access";
import { revalidatePath } from "next/cache";

export async function toggleHomeSectionEnabled(key: string, enabled: boolean) {
  await requirePermission("home");
  await prisma.homeSection.update({ where: { key }, data: { enabled } });
  revalidatePath("/admin/home");
}

export async function saveHomeSection(key: string, payload: { enabled: boolean; data: unknown }) {
  await requirePermission("home");
  await prisma.homeSection.update({
    where: { key },
    data: { enabled: payload.enabled, data: payload.data as never },
  });

  revalidatePath("/admin/home");
  revalidatePath(`/admin/home/${key}`);
}

export async function reorderHomeSections(orderedKeys: string[]) {
  await requirePermission("home");
  await prisma.$transaction(
    orderedKeys.map((key, index) =>
      prisma.homeSection.update({ where: { key }, data: { order: index + 1 } })
    )
  );

  revalidatePath("/admin/home");
}

export async function saveGlobalConfig(data: PrismaJson.GlobalConfigData) {
  await requirePermission("global-config");
  // Merge over what is stored: the header and footer forms send only their own
  // keys, which used to erase every other setting (WhatsApp, popups, ...).
  const record = await prisma.globalConfig.findUniqueOrThrow({ where: { id: "global" } });
  const current = record.data as PrismaJson.GlobalConfigData;
  await prisma.globalConfig.update({ where: { id: "global" }, data: { data: { ...current, ...data } } });

  revalidatePath("/admin/global");
}

export async function saveAdminConfig(data: PrismaJson.AdminConfigData) {
  await requirePermission("global-config");
  await prisma.adminConfig.upsert({
    where: { id: "admin" },
    update: { data },
    create: { id: "admin", data },
  });

  revalidatePath("/admin", "layout");
}
