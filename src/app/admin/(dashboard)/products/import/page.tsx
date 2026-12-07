import { Breadcrumb } from "@/components/admin/breadcrumb";
import { VariableImportWizard } from "@/components/admin/products/import/variable-import-wizard";
import { getCompanyCategoryTree, getProductFamilyOptions } from "@/lib/products";
import { prisma } from "@/lib/prisma";
import { companyIdScope, getAdmin } from "@/lib/access";

export default async function AdminVariableProductImportPage() {
  const admin = await getAdmin();
  const [companies, productFamilies, downloadCategories, industries, subIndustries] = await Promise.all([
    getCompanyCategoryTree(companyIdScope(admin)),
    getProductFamilyOptions(),
    prisma.downloadCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.industry.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, importReference: true } }),
    prisma.subIndustry.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, importReference: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Bulk Import — Variable Products</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload an HTML export, map its columns to product fields, industries, and download
            links, then review and confirm.
          </p>
        </div>
        <Breadcrumb
          items={[
            { label: "Dashboard", href: "/admin" },
            { label: "Products", href: "/admin/products" },
            { label: "Import" },
          ]}
        />
      </div>

      <VariableImportWizard
        companies={companies}
        productFamilies={productFamilies}
        downloadCategories={downloadCategories}
        industries={industries}
        subIndustries={subIndustries}
      />
    </div>
  );
}
