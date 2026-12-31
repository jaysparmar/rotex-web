import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/admin/breadcrumb";
import { PopupConfigForm } from "@/components/admin/home-sections/popup-config-form";

export default async function AdminGlobalPopupPage() {
  const [record, industries] = await Promise.all([
    prisma.globalConfig.findUniqueOrThrow({ where: { id: "global" } }),
    prisma.industry.findMany({ select: { name: true, slug: true }, orderBy: { name: "asc" } }),
  ]);
  const config = record.data as PrismaJson.GlobalConfigData;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Popups</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Image popups with a link, shown on the pages you choose. If two target the same page, the first one wins.
          </p>
        </div>
        <Breadcrumb
          items={[
            { label: "Dashboard", href: "/admin" },
            { label: "Global Config", href: "/admin/global" },
            { label: "Popups" },
          ]}
        />
      </div>

      <PopupConfigForm
        popups={config.popups ?? []}
        industryPages={industries.map((i) => ({ value: `/industries/${i.slug}/*`, label: `${i.name} industry` }))}
      />
    </div>
  );
}
