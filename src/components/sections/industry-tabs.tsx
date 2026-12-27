"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { RotexArrow } from "@/components/ui/rotex-arrow";

type TabItem = { slug: string; name: string };

type Props = {
  sectorSlug: string;
  subIndustries: TabItem[];
};

export function IndustryTabs({ sectorSlug, subIndustries }: Props) {
  const pathname = usePathname();

  // /industries/<sector>/<sub>? — the sub segment is absent on the main sector page.
  const subSlug = pathname.split("/").filter(Boolean)[2];
  // With no sub in the URL the first tab still reads as selected, since the
  // sector page renders that sub-sector's content.
  const activeSlug = subSlug ?? subIndustries[0]?.slug;

  useEffect(() => {
    // Arriving at the bare sector page starts at the top of the hero. Next.js
    // preserves scroll position across the shared (site) layout, so a click from
    // halfway down the home page would otherwise land mid-page.
    if (!subSlug) {
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    // The URL names a sub-sector — jump to its content instead.
    document.getElementById("industry-sub-content")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [subSlug]);

  const stripRef = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState({ overflow: false, atStart: true, atEnd: false });

  const measure = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setScroll({ overflow: max > 1, atStart: el.scrollLeft <= 1, atEnd: el.scrollLeft >= max - 1 });
  }, []);

  // Re-measure when the strip resizes (viewport change, or the arrows appearing).
  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, subIndustries]);

  // Keep the selected tab visible. Only the strip scrolls, never the page.
  useEffect(() => {
    const el = stripRef.current;
    const tab = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !tab) return;
    const strip = el.getBoundingClientRect();
    const box = tab.getBoundingClientRect();
    if (box.left < strip.left) el.scrollBy({ left: box.left - strip.left, behavior: "smooth" });
    else if (box.right > strip.right) el.scrollBy({ left: box.right - strip.right, behavior: "smooth" });
  }, [activeSlug, scroll.overflow]);

  const slideTabs = (direction: 1 | -1) => {
    const el = stripRef.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.7, behavior: "smooth" });
  };

  if (subIndustries.length === 0) return null;

  return (
    <div className="sticky top-20 lg:top-24 z-20 bg-white shadow-[0px_2px_4px_0px_rgba(31,31,31,0.05)]">
      <div className="container">
        {/* Left-aligned with a fixed gap at every breakpoint — justify-between
            spread tabs edge-to-edge on mobile, which looked broken with only
            2 sub-industries (huge gap). Scrolls if the sector has many. */}
        <div className="flex items-center gap-2 border-b border-stone-200">
          {scroll.overflow && <TabArrow dir="prev" disabled={scroll.atStart} onClick={() => slideTabs(-1)} />}
          <div
            ref={stripRef}
            onScroll={measure}
            className="flex min-w-0 flex-1 items-end justify-start gap-6 lg:gap-1 overflow-x-auto no-scrollbar"
          >
          {subIndustries.map((sub) => {
            const isActive = sub.slug === activeSlug;
            return (
              <Link
                key={sub.slug}
                href={`/industries/${sectorSlug}/${sub.slug}`}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className={`shrink-0 p-2.5 lg:px-2.5 lg:py-6 border-b-2 text-sm lg:text-lg font-semibold font-montserrat leading-5 lg:leading-6 whitespace-nowrap transition-colors duration-150 ${
                  isActive
                    ? "border-[#EF3E23] text-[#EF3E23]"
                    : "border-transparent text-stone-900 hover:text-[#EF3E23]"
                }`}
              >
                {sub.name}
              </Link>
            );
          })}
          </div>
          {scroll.overflow && <TabArrow dir="next" disabled={scroll.atEnd} onClick={() => slideTabs(1)} />}
        </div>
      </div>
    </div>
  );
}

function TabArrow({ dir, disabled, onClick }: { dir: "prev" | "next"; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "prev" ? "Previous sub-industries" : "Next sub-industries"}
      className="size-8 lg:size-10 shrink-0 rounded-full flex items-center justify-center bg-stone-100 hover:bg-stone-200 transition-colors duration-200 disabled:opacity-40 disabled:pointer-events-none"
    >
      <RotexArrow size={9} color="#EF3E23" className={dir === "prev" ? "rotate-180" : undefined} />
    </button>
  );
}
