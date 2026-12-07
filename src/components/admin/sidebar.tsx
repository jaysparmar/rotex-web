"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  Package,
  Factory,
  Home,
  Info,
  Settings,
  Handshake,
  Quote,
  Mail,
  BookOpen,
  Globe,
  Award,
  Phone,
  Layers,
  ChevronDown,
  Images,
  Briefcase,
  Truck,
  FileText,
  Download,
  Wrench,
  Shield,
  Building2,
  SlidersHorizontal,
  Tag,
  Search,
  ListChecks,
  FolderOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  canSeeHref,
  useAdminAccess,
} from "@/components/admin/admin-access-context";

export const PAGE_ITEMS = [
  { href: "/admin/home", label: "Home Page", icon: Home },
  { href: "/admin/about", label: "About Page", icon: Info },
  { href: "/admin/contact", label: "Contact Page", icon: Phone },
  {
    href: "/admin/channel-partner",
    label: "Channel Partner Page",
    icon: Handshake,
  },
  { href: "/admin/career", label: "Career Page", icon: Briefcase },
  { href: "/admin/supplier", label: "Supplier Page", icon: Truck },
  {
    href: "/admin/partner-sales-tools",
    label: "Partner Sales Tools",
    icon: Wrench,
  },
  { href: "/admin/legal", label: "Legal Pages", icon: Shield },
];

export const NAV_ITEMS = [
  { href: "/admin/media", label: "Media Library", icon: Images },
  { href: "/admin/awards", label: "Awards", icon: Award },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/attributes", label: "Attributes", icon: SlidersHorizontal },
  { href: "/admin/import-files", label: "Import Files", icon: FolderOpen },
  { href: "/admin/companies", label: "Companies", icon: Building2 },
  { href: "/admin/categories", label: "Categories", icon: Layers },
  { href: "/admin/industries", label: "Industries", icon: Factory },
  { href: "/admin/partners", label: "Partners", icon: Handshake },
  { href: "/admin/certifications", label: "Certifications", icon: Award },
  { href: "/admin/countries", label: "Countries", icon: Globe },
  { href: "/admin/job-postings", label: "Job Postings", icon: Briefcase },
  {
    href: "/admin/job-applications",
    label: "Job Applications",
    icon: FileText,
  },
  { href: "/admin/downloads", label: "Downloads", icon: Download },
  {
    href: "/admin/download-categories",
    label: "Download Categories",
    icon: Tag,
  },
  { href: "/admin/customer-stories", label: "Customer Stories", icon: Quote },
  { href: "/admin/resources", label: "Resources", icon: BookOpen },
  { href: "/admin/enquiries", label: "Enquiries", icon: Mail },
  { href: "/admin/forms", label: "Form Fields", icon: ListChecks },
  { href: "/admin/global", label: "Global Config", icon: Settings },
  { href: "/admin/seo", label: "SEO Settings", icon: Search },
];

export const DASHBOARD_ITEM = {
  href: "/admin",
  label: "Dashboard",
  icon: LayoutDashboard,
};

function navItem(href: string) {
  const item = NAV_ITEMS.find((i) => i.href === href);
  if (!item) throw new Error(`Unknown nav item: ${href}`);
  return item;
}

// Groups the same NAV_ITEMS entries under section labels for sidebar display —
// NAV_ITEMS itself stays flat since admin-search.tsx spreads it directly.
export const NAV_GROUPS: { label: string; items: typeof NAV_ITEMS }[] = [
  {
    label: "Catalog",
    items: [
      "/admin/products",
      "/admin/attributes",
      "/admin/companies",
      "/admin/categories",
      "/admin/import-files",
    ].map(navItem),
  },
  {
    label: "Industries",
    items: [
      "/admin/industries",
      "/admin/countries",
      "/admin/partners",
      "/admin/certifications",
    ].map(navItem),
  },
  {
    label: "Content",
    items: [
      "/admin/resources",
      "/admin/customer-stories",
      "/admin/awards",
      "/admin/media",
      "/admin/downloads",
      "/admin/download-categories",
    ].map(navItem),
  },
  {
    label: "Careers",
    items: ["/admin/job-postings", "/admin/job-applications"].map(navItem),
  },
  {
    label: "Engagement",
    items: ["/admin/enquiries", "/admin/forms"].map(navItem),
  },
  {
    label: "System",
    items: ["/admin/global", "/admin/seo"].map(navItem),
  },
];

export function AdminNavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const access = useAdminAccess();
  const pageItems = PAGE_ITEMS.filter(({ href }) => canSeeHref(access, href));
  const navGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(({ href }) => canSeeHref(access, href)),
  })).filter((group) => group.items.length > 0);
  const pagesActive = pageItems.some(({ href }) => pathname.startsWith(href));
  const [pagesOpen, setPagesOpen] = useState(pagesActive);

  useEffect(() => {
    if (pagesActive) setPagesOpen(true);
  }, [pagesActive]);

  return (
    <nav className="flex-1 space-y-1 overflow-y-auto p-3">
      <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        General
      </p>
      <Link href="/admin" className="block" onClick={onNavigate}>
        <Button
          variant={pathname === "/admin" ? "secondary" : "ghost"}
          className="h-9 w-full justify-start gap-3 px-3 text-sm font-medium"
        >
          <LayoutDashboard className="size-4" />
          Dashboard
        </Button>
      </Link>

      {pageItems.length > 0 && (
        <div>
          <Button
            variant={pagesActive && !pagesOpen ? "secondary" : "ghost"}
            onClick={() => setPagesOpen((v) => !v)}
            className="h-9 w-full justify-start gap-3 px-3 text-sm font-medium"
          >
            <Layers className="size-4" />
            Pages
            <ChevronDown
              className={cn(
                "ml-auto size-3.5 transition-transform",
                pagesOpen && "rotate-180",
              )}
            />
          </Button>
          {pagesOpen && (
            <div className="mt-1 space-y-1 border-l border-border pl-3">
              {pageItems.map(({ href, label, icon: Icon }) => {
                const active = pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className="block"
                    onClick={onNavigate}
                  >
                    <Button
                      variant={active ? "secondary" : "ghost"}
                      className="h-9 w-full justify-start gap-3 px-3 text-sm font-medium"
                    >
                      <Icon className="size-4" />
                      {label}
                    </Button>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {navGroups.map((group) => (
        <div key={group.label} className="pt-3">
          <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {group.label}
          </p>
          {group.items.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className="block"
                onClick={onNavigate}
              >
                <Button
                  variant={active ? "secondary" : "ghost"}
                  className="h-9 w-full justify-start gap-3 px-3 text-sm font-medium"
                >
                  <Icon className="size-4" />
                  {label}
                </Button>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function AdminSidebarLogo({
  logoLight,
  logoDark,
}: {
  logoLight: string;
  logoDark: string;
}) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const logo = mounted && resolvedTheme === "light" ? logoLight : logoDark;

  return (
    <Image
      src={logo}
      alt="Rotex"
      width={120}
      height={28}
      unoptimized
      className="h-7 w-auto object-contain"
      priority
    />
  );
}

export function AdminSidebar({
  logoLight,
  logoDark,
}: {
  logoLight: string;
  logoDark: string;
}) {
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-card lg:flex">
      <div className="flex h-14 items-center border-b border-border px-5">
        <AdminSidebarLogo logoLight={logoLight} logoDark={logoDark} />
      </div>

      <AdminNavContent />
    </aside>
  );
}
