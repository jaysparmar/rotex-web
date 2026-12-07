"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  assertCategoryAccess,
  assertCompanyAccess,
  assertSubCategoryAccess,
  requirePermission,
  requireSuperadmin,
} from "@/lib/access";

type CompanyData = {
  name: string;
  slug: string;
};

type CategoryData = {
  name: string;
  slug: string;
  image?: string;
  mobileImage?: string;
  description?: string;
  order: number;
  importReference?: string;
  faqs?: PrismaJson.CategoryFaqs;
};

type SubCategoryData = CategoryData;

function revalidateCompanies() {
  revalidatePath("/admin/companies");
  revalidatePath("/admin/categories");
  revalidatePath("/downloads");
  revalidatePath("/products");
  revalidatePath("/");
}

// Companies themselves are superadmin-only; categories and sub-categories are
// managed by anyone with the "categories" permission, within their companies.

export async function createCompany(data: CompanyData) {
  await requireSuperadmin();
  const company = await prisma.company.create({ data });
  revalidateCompanies();
  return { id: company.id };
}

export async function updateCompany(id: string, data: CompanyData) {
  await requireSuperadmin();
  await prisma.company.update({ where: { id }, data });
  revalidateCompanies();
}

export async function deleteCompany(id: string) {
  await requireSuperadmin();
  await prisma.company.delete({ where: { id } });
  revalidateCompanies();
}

export async function createCategory(companyId: string, data: CategoryData) {
  const admin = await requirePermission("categories");
  assertCompanyAccess(admin, companyId);
  await prisma.company.findUniqueOrThrow({ where: { id: companyId } });
  const category = await prisma.category.create({ data: { ...data, companyId } });
  revalidateCompanies();
  return { id: category.id };
}

export async function updateCategory(id: string, data: CategoryData) {
  const admin = await requirePermission("categories");
  await assertCategoryAccess(admin, id);
  await prisma.category.update({ where: { id }, data });
  revalidateCompanies();
}

export async function deleteCategory(id: string) {
  const admin = await requirePermission("categories");
  await assertCategoryAccess(admin, id);
  await prisma.category.delete({ where: { id } });
  revalidateCompanies();
}

export async function createSubCategory(categoryId: string, data: SubCategoryData) {
  const admin = await requirePermission("categories");
  await assertCategoryAccess(admin, categoryId);
  await prisma.category.findUniqueOrThrow({ where: { id: categoryId } });
  const subCategory = await prisma.subCategory.create({ data: { ...data, categoryId } });
  revalidateCompanies();
  return { id: subCategory.id };
}

export async function updateSubCategory(id: string, data: SubCategoryData) {
  const admin = await requirePermission("categories");
  await assertSubCategoryAccess(admin, id);
  await prisma.subCategory.update({ where: { id }, data });
  revalidateCompanies();
}

export async function deleteSubCategory(id: string) {
  const admin = await requirePermission("categories");
  await assertSubCategoryAccess(admin, id);
  await prisma.subCategory.delete({ where: { id } });
  revalidateCompanies();
}
