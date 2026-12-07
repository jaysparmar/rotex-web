"use server";

import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { buildProductWhere, type ProductFilterParams } from "@/lib/product-filters";
import {
  AccessError,
  assertCompanyAccess,
  assertProductAccess,
  assertVariantAccess,
  companyScope,
  requirePermission,
  type AdminContext,
} from "@/lib/access";

type ContentFields = {
  certificates: string[];
  features: string | null;
  specifications: { key: string; value: string }[];
  downloads: { title: string; description: string; url: string }[];
};

export type ProductInput = ContentFields & {
  modelNumber: string;
  name: string;
  image: string | null;
  productFamily: string;
  productType: string;
  companyId: string;
  categoryId: string;
  subCategoryId: string | null;
  industryId: string | null;
  subIndustryId: string | null;
  industriesServed: string | null;
};

export type VariantInput = ContentFields & {
  size: string | null;
  variantType: string | null;
  orifice: string | null;
  minOperatingTemp: string | null;
  maxOperatingTemp: string | null;
  flowFactor: string | null;
};

function revalidateProducts(id?: string) {
  revalidatePath("/admin/products");
  if (id) revalidatePath(`/admin/products/${id}`);
}

/** The company must be allowed, and the category/sub-category must belong to it. */
async function assertProductTarget(admin: AdminContext, data: ProductInput) {
  assertCompanyAccess(admin, data.companyId);
  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
    select: { companyId: true },
  });
  if (!category || category.companyId !== data.companyId) {
    throw new AccessError("FORBIDDEN", "Category does not belong to the selected company");
  }
  if (data.subCategoryId) {
    const sub = await prisma.subCategory.findUnique({
      where: { id: data.subCategoryId },
      select: { categoryId: true },
    });
    if (!sub || sub.categoryId !== data.categoryId) {
      throw new AccessError("FORBIDDEN", "Sub-category does not belong to the selected category");
    }
  }
}

function scopedWhere(admin: AdminContext, filter: ProductFilterParams) {
  return { AND: [buildProductWhere(filter), companyScope(admin)] };
}

export async function createProduct(data: ProductInput) {
  const admin = await requirePermission("products");
  await assertProductTarget(admin, data);
  const product = await prisma.product.create({
    data: { ...data, slug: slugify(`${data.name}-${data.modelNumber}`) },
  });
  revalidateProducts();
  return { id: product.id };
}

export async function updateProduct(id: string, data: ProductInput) {
  const admin = await requirePermission("products");
  await assertProductAccess(admin, id);
  await assertProductTarget(admin, data);
  await prisma.product.update({ where: { id }, data });
  revalidateProducts(id);
}

export async function deleteProduct(id: string) {
  const admin = await requirePermission("products");
  await assertProductAccess(admin, id);
  await prisma.product.delete({ where: { id } });
  revalidateProducts(id);
}

export async function deleteProducts(ids: string[]) {
  const admin = await requirePermission("products");
  const result = await prisma.product.deleteMany({
    where: { id: { in: ids }, ...companyScope(admin) },
  });
  revalidateProducts();
  return { count: result.count };
}

export async function countProductsByFilter(filter: ProductFilterParams) {
  const admin = await requirePermission("products");
  return prisma.product.count({ where: scopedWhere(admin, filter) });
}

export async function deleteProductsByFilter(filter: ProductFilterParams) {
  const admin = await requirePermission("products");
  const result = await prisma.product.deleteMany({ where: scopedWhere(admin, filter) });
  revalidateProducts();
  return { count: result.count };
}

export async function createVariant(productId: string, data: VariantInput) {
  const admin = await requirePermission("products");
  await assertProductAccess(admin, productId);
  const variant = await prisma.productVariant.create({ data: { ...data, productId } });
  revalidateProducts(productId);
  return { id: variant.id };
}

export async function updateVariant(id: string, data: VariantInput) {
  const admin = await requirePermission("products");
  await assertVariantAccess(admin, id);
  const variant = await prisma.productVariant.update({ where: { id }, data });
  revalidateProducts(variant.productId);
}

export async function deleteVariant(id: string) {
  const admin = await requirePermission("products");
  await assertVariantAccess(admin, id);
  const variant = await prisma.productVariant.delete({ where: { id } });
  revalidateProducts(variant.productId);
}
