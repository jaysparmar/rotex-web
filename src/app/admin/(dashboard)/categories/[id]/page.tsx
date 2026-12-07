import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { canAccessCompany, companyIdScope, getAdmin } from "@/lib/access";
import { Breadcrumb } from "@/components/admin/breadcrumb";
import { Button } from "@/components/ui/button";
import { CategoryFlatEditForm } from "@/components/admin/categories/category-flat-edit-form";

export default async function AdminEditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = await getAdmin();

  const [category, companies] = await Promise.all([
    prisma.category.findUnique({ where: { id } }),
    prisma.company.findMany({ where: companyIdScope(admin), orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!category || !canAccessCompany(admin, category.companyId)) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{category.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Edit this category.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={`/products?category=${category.slug}`} target="_blank" rel="noopener noreferrer" />}
          >
            <ExternalLink />
            View Products
          </Button>
          <Breadcrumb
            items={[
              { label: "Dashboard", href: "/admin" },
              { label: "Categories", href: "/admin/categories" },
              { label: category.name },
            ]}
          />
        </div>
      </div>

      <CategoryFlatEditForm companies={companies} category={category} />
    </div>
  );
}
