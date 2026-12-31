// ZingHR's hosted job listing. It is cross-origin, so the frame cannot size itself
// to its content. Instead it fills the screen below the navbar, so it reads as a
// page of its own; scrolling carries on to the site once the listing ends.
const CAREER_PORTAL_URL =
  "https://zingnext.zinghr.com/zingtalent/career-website-config?CareerClientKey=71277b7e-b03e-42b7-99ab-666af3f4ccb8";

export function CareerPortalSection({ heading = "Open Positions" }: { heading?: string }) {
  // No heading of our own: the portal renders its own "Open Positions" title.
  return (
    <section id="positions" className="scroll-mt-20 lg:scroll-mt-24 bg-white">
      <iframe
        src={CAREER_PORTAL_URL}
        title={heading}
        loading="lazy"
        className="block w-full h-[calc(100svh-5rem)] lg:h-[calc(100svh-6rem)] min-h-125 border-0"
      />
    </section>
  );
}
