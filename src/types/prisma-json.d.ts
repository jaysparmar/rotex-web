declare global {
  namespace PrismaJson {
    type StringList = string[];
    type CardList = { title: string; description: string }[];
    type GalleryList = { url: string; size?: "wide" | "narrow" }[];

    type IndustryStats = {
      value: string;
      suffix?: string;
      label: string;
    }[];

    type IndustryWhyChoose = {
      title: string;
      highlight: string;
      cards: { title: string; description: string }[];
    };

    type FooterLink = { label: string; href: string };

    type MegaMenuSubItem = { label: string; description: string; href: string };
    type MegaMenuCategory = {
      label: string;
      items: MegaMenuSubItem[];
      viewAllLabel?: string;
      viewAllHref?: string;
    };
    type CategorySwitcherMenu = {
      type: "category-switcher";
      categories: MegaMenuCategory[];
      cta: { text: string; href: string };
    };

    type FlatItem = { label: string; href: string };
    type FlatGroup = {
      heading: string;
      href?: string;
      description?: string;
      image?: string;
      /* Resolved server-side alongside `image` for resource-backed groups (Blogs/News/Case Studies) — not admin-edited directly. */
      imageCaption?: string;
      imageHref?: string;
      items?: FlatItem[];
      itemColumns?: FlatItem[][];
    };
    type FlatColumn = { groups: FlatGroup[]; className?: string };
    type FlatMenu = {
      type: "flat";
      columns: FlatColumn[];
      image?: string;
      imageCaption?: string;
      cta?: { text: string; href: string };
    };

    type MegaMenuConfig = CategorySwitcherMenu | FlatMenu;

    type MegaMenuSource = {
      type: "industries" | "products";
      selectedIds: string[];
      cta?: { text: string; href: string };
      image?: string;
      imageCaption?: string;
    };

    type NavItem = {
      id: string;
      label: string;
      href: string;
      enabled: boolean;
      megaMenu?: MegaMenuConfig | null;
      megaMenuSource?: MegaMenuSource | null;
    };

    type FooterColumnSource =
      | { type: "industries"; selectedIds: string[] }
      | { type: "categories"; selectedIds: string[] };
    type FooterColumn = {
      id: string;
      heading: string;
      enabled: boolean;
      links: FooterLink[];
      source?: FooterColumnSource | null;
    };

    type GlobalConfigData = {
      logo: { src: string; alt: string; href: string };
      favicon?: { src: string };
      header: { nav: NavItem[]; cta: { label: string; href: string } };
      footer: {
        tagline: string;
        columns: FooterColumn[];
        social: { id: string; platform: string; href: string }[];
        /* `links` is resolved server-side from current LegalPage rows (see resolveFooterLegalLinks)
           and not admin-edited directly; `disabledLegalKeys` controls which ones show. */
        legal: { copyright: string; links: FooterLink[]; disabledLegalKeys?: string[] };
        contact: { email: string; phone: string; address: string };
      };
      /* Gate for /join/partner-sales-tools. Read server-side only. */
      partnerTools?: { password: string };
      /* Floating WhatsApp button, bottom-right on every public page. */
      whatsapp?: { enabled: boolean; link: string };
      /* Floating "Ask AI" button that opens an iframe panel, bottom-right on every public page. */
      askAi?: { enabled: boolean; iframeUrl: string; label?: string };
      /* When enabled, every public page is rewritten to the maintenance page. /admin keeps working. */
      maintenance?: { enabled: boolean; title?: string; message?: string };
      /* Image popups shown on chosen public pages (see src/lib/popup.ts). */
      popups?: SitePopupData[];
    };

    type SitePopupData = {
      id: string;
      enabled: boolean;
      name: string;
      image: { src: string; alt: string };
      link: string;
      newTab: boolean;
      /* Page patterns: "*" for all, "/path" exact, "/path/*" for a path and everything under it. */
      pages: string[];
      /* Extra patterns typed by the admin, one per line. */
      customPaths: string;
      frequency: "session" | "always";
    };

    type AdminConfigData = {
      sidebarLogoLight: string;
      sidebarLogoDark: string;
      /* Used site-wide as the backdrop shown behind images while they load or when the real src is missing. */
      fallbackPlaceholderImage: string;
    };

    /* One row per enquiry-style form (contact, industry, product-quote, supplier,
       channel-partner). `fields` is keyed by the common field key (see src/lib/form-config.ts)
       — true shows the field on that form's site-facing render, false hides it. `industryIds`
       is the allow-list for the "Industry Served" dropdown (specific Industry/SubIndustry ids)
       — empty means nothing is picked yet, so no options show. Job application form is separate
       and not covered here. */
    type FormConfigData = Record<
      string,
      { fields: Record<string, boolean>; industryIds: string[]; enquiryTypeOrder?: string[] }
    >;

    /* Admin-editable display label + order for the fixed Product Type option set — shared
       across every common form. `key` is the fixed, never-edited canonical option value. */
    type ProductTypeList = { key: string; label: string }[];

    type SeoMetaData = {
      title: string;
      description: string;
      keywords: string[];
      ogImage: { src: string; alt: string };
      canonical: string;
      noindex: boolean;
      schema: string;
    };

    type SpecList = { key: string; value: string }[];
    type DownloadList = {
      title: string;
      description: string;
      url: string;
      categoryId: string;
      tab?: string;
    }[];

    type JobPerks = { icon: string; label: string }[];

    type PartnerTool = { icon: string; title: string; description: string; link: string };
  }
}

export {};
