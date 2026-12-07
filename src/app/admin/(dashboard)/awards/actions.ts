"use server";

import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/access";
import { revalidatePath } from "next/cache";

type AwardInput = {
  slug: string;
  title: string;
  description: string;
  year: string;
  image: string;
  url: string;
  published: boolean;
};

function revalidateAwards() {
  revalidatePath("/admin/awards");
  revalidatePath("/about/awards");
}

export async function createAward(data: AwardInput) {
  await requirePermission("awards");
  await prisma.award.create({ data });
  revalidateAwards();
}

export async function updateAward(id: string, data: AwardInput) {
  await requirePermission("awards");
  await prisma.award.update({ where: { id }, data });
  revalidateAwards();
}

export async function deleteAward(id: string) {
  await requirePermission("awards");
  await prisma.award.delete({ where: { id } });
  revalidateAwards();
}

export async function toggleAwardPublished(id: string, published: boolean) {
  await requirePermission("awards");
  await prisma.award.update({ where: { id }, data: { published } });
  revalidateAwards();
}
