"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { IoChevronBack, IoChevronForward } from "react-icons/io5";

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

  const scrollerRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ overflowing: false, atStart: true, atEnd: true });

  const updateEdges = () => {
    const el = scrollerRef.current;
    if (!el) return;
    // Widths do not depend on whether the arrows are showing: compare against
    // the whole row, so adding the arrows cannot toggle them off again.
    const rowWidth = el.parentElement?.clientWidth ?? el.clientWidth;
    setEdges({
      overflowing: el.scrollWidth > rowWidth + 1,
      atStart: el.scrollLeft <= 1,
      atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1,
    });
  };

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    // Web fonts can widen the tabs after first paint without resizing the row.
    document.fonts.ready.then(updateEdges);
    return () => observer.disconnect();
  }, [subIndustries]);

  // Keep the selected tab visible. Only the row scrolls, never the page.
  useEffect(() => {
    const el = scrollerRef.current;
    const tab = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !tab) return;
    const offset = tab.getBoundingClientRect().left - el.getBoundingClientRect().left;
    el.scrollBy({ left: offset - (el.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [activeSlug, edges.overflowing]);

  const slide = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.7, behavior: "smooth" });
  };

  if (subIndustries.length === 0) return null;

  const arrowClass =
    "shrink-0 flex size-8 lg:size-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-900 transition-colors enabled:hover:border-[#EF3E23] enabled:hover:text-[#EF3E23] disabled:opacity-30 disabled:cursor-default";

  return (
    <div className="sticky top-20 lg:top-24 z-20 bg-white shadow-[0px_2px_4px_0px_rgba(31,31,31,0.05)]">
      <div className="container">
        {/* Left-aligned with a fixed gap at every breakpoint — justify-between
            spread tabs edge-to-edge on mobile, which looked broken with only
            2 sub-industries (huge gap). Arrows appear if the sector has too many. */}
        <div className="flex items-center gap-2 lg:gap-3 border-b border-stone-200">
          {edges.overflowing && (
            <button type="button" aria-label="Previous tabs" onClick={() => slide(-1)} disabled={edges.atStart} className={arrowClass}>
              <IoChevronBack size={18} />
            </button>
          )}
          <div
            ref={scrollerRef}
            onScroll={updateEdges}
            className="flex min-w-0 flex-1 items-end justify-start gap-6 lg:gap-1 overflow-x-auto no-scrollbar -mb-px"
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
          {edges.overflowing && (
            <button type="button" aria-label="Next tabs" onClick={() => slide(1)} disabled={edges.atEnd} className={arrowClass}>
              <IoChevronForward size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
