import { Breadcrumb } from "@/components/admin/breadcrumb";
import { ProductEditForm } from "@/components/admin/products/product-edit-form";
import { prisma } from "@/lib/prisma";
import { companyIdScope, getAdmin } from "@/lib/access";
import { getCompanyCategoryTree, getProductFamilyOptions } from "@/lib/products";

export default async function AdminNewProductPage() {
  const admin = await getAdmin();
  const [companies, productFamilies, downloadCategories, certifications, industryOptions, subIndustryOptions] = await Promise.all([
    getCompanyCategoryTree(companyIdScope(admin)),
    getProductFamilyOptions(),
    prisma.downloadCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.certification.findMany({ orderBy: { name: "asc" } }),
    prisma.industry.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.subIndustry.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">New Product</h1>
          <p className="mt-1 text-sm text-muted-foreground">Add a new product to the catalog.</p>
        </div>
        <Breadcrumb
          items={[
            { label: "Dashboard", href: "/admin" },
            { label: "Products", href: "/admin/products" },
            { label: "New" },
          ]}
        />
      </div>

      <ProductEditForm
        companies={companies}
        productFamilies={productFamilies}
        downloadCategories={downloadCategories}
        certificationOptions={certifications.map((c) => c.name)}
        industryOptions={industryOptions}
        subIndustryOptions={subIndustryOptions}
      />
    </div>
  );
}
