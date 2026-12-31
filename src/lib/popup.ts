// Page targeting and link rules for site popups. Safe to import from client components.

export const ALL_PAGES = "*";

export const POPUP_PAGES: { value: string; label: string }[] = [
  { value: ALL_PAGES, label: "All pages" },
  { value: "/", label: "Home" },
  { value: "/products", label: "Products listing" },
  { value: "/product/*", label: "Product detail pages" },
  { value: "/downloads", label: "Downloads" },
  { value: "/about", label: "About Us" },
  { value: "/about/awards", label: "Awards" },
  { value: "/contact", label: "Contact Us" },
  { value: "/join/career", label: "Career" },
  { value: "/join/channel-partner", label: "Channel Partner" },
  { value: "/join/supplier", label: "Supplier" },
  { value: "/join/partner-sales-tools", label: "Partner Sales Tools" },
  { value: "/blogs/*", label: "Blogs" },
  { value: "/news-updates/*", label: "News & Updates" },
  { value: "/case-studies/*", label: "Case Studies" },
  { value: "/csr/*", label: "CSR" },
  { value: "/industries/*", label: "All industry pages" },
];

export function parseCustomPaths(value: string): string[] {
  return value.split("\n").map((line) => line.trim()).filter(Boolean);
}

function matches(pattern: string, pathname: string): boolean {
  if (pattern === ALL_PAGES) return true;
  if (pattern.endsWith("/*")) {
    const base = pattern.slice(0, -2);
    return pathname === base || pathname.startsWith(`${base}/`);
  }
  return pathname === (pattern.length > 1 ? pattern.replace(/\/$/, "") : pattern);
}

export function popupShowsOn(popup: PrismaJson.SitePopupData, pathname: string): boolean {
  return [...popup.pages, ...parseCustomPaths(popup.customPaths)].some((p) => matches(p, pathname));
}

/** Blank, a path on this site, or an http(s), mailto or tel link. Keeps out `javascript:`. */
export function isSafePopupLink(link: string): boolean {
  return link === "" || /^(https?:\/\/|\/(?![/\\])|mailto:|tel:)/i.test(link);
}
