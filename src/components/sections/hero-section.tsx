
"use client";
import { useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { VideoPlayer } from "@/components/ui/video-player";
import { ImageView } from "@/components/ui/image-view";
import { RotexArrow } from "@/components/ui/rotex-arrow";
import { getYoutubeId } from "@/lib/utils";
import defaultPoster from "@/assets/Images/breadcurmbBackgrounds/default_bg.jpg";

function ArrowBtn({
  dir,
  onClick,
}: {
  dir: "prev" | "next";
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="size-10 rounded-full flex items-center justify-center bg-stone-100 hover:bg-stone-200 transition-colors duration-200"
      aria-label={dir === "prev" ? "Previous" : "Next"}
    >
      <RotexArrow
        size={9}
        color="#EF3E23"
        className={dir === "prev" ? "rotate-180" : undefined}
      />
    </button>
  );
}

type CtaButton = { label: string; href: string };
type Slide = {
  id: string;
  published?: boolean;
  // Missing on slides saved before this existed — treated as "hexagon".
  layout?: "hexagon" | "fullBg";
  title: { prefix: string; highlight: string; suffix: string };
  description: string;
  media: { type: "image" | "video"; src: string; alt?: string; mobileSrc?: string; poster?: string };
  cta_buttons: CtaButton[];
};

type HeroSectionProps = {
  slides?: Slide[];
};

const defaultSlides: Slide[] = [
  {
    id: "default_1",
    title: { prefix: "", highlight: "Flow Control.", suffix: "Where It Matters Most." },
    description:
      "Engineered precise solutions that reduce downtime, enhance safety, and ensure uninterrupted operations across critical industry applications.",
    media: { type: "video", src: "https://www.w3schools.com/html/mov_bbb.mp4" },
    cta_buttons: [
      { label: "EXPLORE SOLUTIONS", href: "/industries" },
      { label: "DOWNLOAD 'ZERO DOWNTIME BLUE PRINT'", href: "/downloads" },
    ],
  },
];

/* Admin-set thumbnail, else the default image. YouTube links without one keep
   YouTube's own thumbnail. */
function videoPoster(media: Slide["media"]) {
  return media.poster || (getYoutubeId(media.src) ? undefined : defaultPoster.src);
}

/* Figma: 577×496 exact */
const HEX_W = 577;
const HEX_H = 496;

/* Regular hexagon with 20px rounded corners, in objectBoundingBox (0–1).
   Vertices: TL(0.25,0) TR(0.75,0) R(1,0.5) BR(0.75,1) BL(0.25,1) L(0,0.5)
   Each Q bezier cuts 20px off the corner using computed tangent offsets. */
const HEX_PATH_BB =
  "M0.2847,0 L0.7153,0 Q0.75,0 0.7674,0.0349 L0.9826,0.4653 Q1.0,0.5 0.9826,0.5347 L0.7674,0.9651 Q0.75,1.0 0.7153,1.0 L0.2847,1.0 Q0.25,1.0 0.2326,0.9651 L0.0174,0.5347 Q0.0,0.5 0.0174,0.4653 L0.2326,0.0349 Q0.25,0 0.2847,0 Z";

/* Left-edge stroke — three Q beziers matching every rounded corner of HEX_PATH_BB:
   TL corner Q(144.25,0), L vertex Q(0,248), BL corner Q(144.25,496) */
const HEX_LEFT_EDGE =
  "M164.27,0 Q144.25,0 134.21,17.31 L10.04,230.79 Q0,248 10.04,265.21 L134.21,478.69 Q144.25,496 164.27,496";

export function HeroSection({ slides = defaultSlides }: HeroSectionProps) {
  const publishedSlides = slides.filter((s) => s.published !== false);
  const activeSlides = publishedSlides.length > 0 ? publishedSlides : defaultSlides;

  const [index, setIndex] = useState(0);
  const slide = activeSlides[index % activeSlides.length];

  // The first slide must paint from the server HTML, not wait for framer to
  // hydrate and fade it in — `initial={{opacity:0}}` ships opacity:0 inline, so
  // the hero title/body (the LCP element) stayed invisible until JS ran. Only
  // slide *changes* get the crossfade.
  const seenRef = useRef(false);
  const fadeIn = seenRef.current ? { opacity: 0 } : (false as const);
  if (index !== 0) seenRef.current = true;

  const prev = () => setIndex(i => (i - 1 + activeSlides.length) % activeSlides.length);
  const next = () => setIndex(i => (i + 1) % activeSlides.length);
  const hasMultipleSlides = activeSlides.length > 1;

  const titleText = [slide.title.prefix, slide.title.highlight, slide.title.suffix].filter(Boolean).join(" ");
  const isFullBg = (slide.layout ?? "hexagon") === "fullBg";

  return (
    <section className="relative w-full flex justify-center overflow-hidden bg-stone-900">
      {/* Full-background slides: media spans the whole section edge-to-edge (not capped to
          the 1440px content canvas below), so it never gutters out on wide viewports. */}
      {isFullBg && <SlideBackgroundMedia index={index} media={slide.media} title={titleText} fadeIn={fadeIn} />}

      {/* 1440×740 canvas — centers on wide viewports, fills narrow ones. Full-background
          slides need an explicit mobile floor too, since below `lg` the canvas height is
          otherwise just whatever the content needs, leaving no room for the media layer. */}
      <div className={`relative w-full max-w-[1440px] lg:h-[740px] ${isFullBg ? "min-h-[600px]" : ""}`}>

        {!isFullBg && (
          /* Hex slider — desktop only; Figma: left 784px (54.44%), width 577px (40.07%),
             centred on y=408 (top 160px at full size). Percentages keep it inside the
             canvas between `lg` and 1440px. */
          <div
            className="absolute z-20 hidden lg:block -translate-y-1/2"
            style={{ left: "54.44%", top: "408px", width: "40.07%" }}
          >
            <HexSlider index={index} media={slide.media} title={titleText} fadeIn={fadeIn} />
          </div>
        )}

        {/* Content block — Figma: left 80px, top 404.5px, gap-9
            Mobile: relative flow with padding, offset below the fixed h-20 header (80px) + 40px gap;
            Desktop: absolute positioned, anchored to the canvas bottom (not a fixed top offset) so
            the buttons/nav row stays put at its original Figma position while a longer title grows
            upward above it. `lg:top-24` clamps that growth to clear the fixed h-24 header instead
            of letting a long title scroll up under it once the header turns solid.
            Right edge pinned to the hex slider's right edge (94.51%) instead of a fixed width, so
            the CTA row below can stretch to meet it and push the arrow nav flush right. */}
        {/* Full-background slides push the title/body to the top of the canvas and leave the
            CTA row + slide nav at the bottom (`justify-between`); hexagon slides stay
            bottom-anchored as a group. */}
        <div className={`relative lg:absolute z-30 flex flex-col justify-center gap-5 lg:gap-9 px-5 pt-30 pb-0 lg:px-0 lg:pt-0 lg:left-[80px] lg:right-[5.49%] ${isFullBg ? "lg:top-24 lg:bottom-[48px] lg:justify-center" : "lg:top-24 lg:bottom-[48px] lg:justify-end"}`}>

          {/* Fixed min-height so the button/nav row below stays put across slides —
              text length varies per slide, so without this the row shifted up/down
              on every Next/Prev click. */}
          <div className={`relative min-h-[128px] ${isFullBg ? "" : "lg:min-h-[210px]"}`}>
            <AnimatePresence mode="wait">
              <motion.div
                key={slide.id}
                initial={fadeIn}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: "easeInOut" }}
                className="flex flex-col gap-1 lg:gap-5"
              >
                {/* Figma — mobile: 24px / leading-8; desktop: 48px / leading-[58px] */}
                <h1
                  className={`max-w-[597px] ${isFullBg ? "" : "lg:max-w-[min(597px,calc(54.44vw-100px))]"} text-white font-normal leading-8 lg:leading-[58px]`}
                  style={{
                    fontFamily: "'Montserrat', sans-serif",
                    fontSize: "clamp(24px, 3.33vw, 48px)",
                    letterSpacing: "-1.3px",
                  }}
                >
                  {slide.title.prefix && <span>{slide.title.prefix} </span>}
                  {slide.title.highlight && (
                    <span className="text-gradient-highlight">{slide.title.highlight}</span>
                  )}
                  {slide.title.suffix && (
                    <span className="block lg:inline lg:ml-2">{slide.title.suffix}</span>
                  )}
                </h1>

                {/* Body Copy 2 on mobile (14px), Body Copy 1 on desktop (16px) — per design team feedback, was too small at 12px */}
                <p
                  className={`max-w-[547px] ${isFullBg ? "" : "lg:max-w-[min(547px,calc(54.44vw-100px))]"} text-stone-300 lg:text-subtext text-sm lg:text-base font-medium leading-5 lg:leading-6`}
                  style={{ fontFamily: "'Montserrat', sans-serif" }}
                >
                  {slide.description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Mobile: stacked, content-width buttons */}
          <div className="flex flex-col items-start gap-3 lg:hidden">
            {slide.cta_buttons.map((btn) => (
              <HeroOutlineBtn key={`${btn.label}-${btn.href}`} href={btn.href}>{btn.label}</HeroOutlineBtn>
            ))}
          </div>

          {/* Desktop: buttons + arrow nav on one line, nav pushed to the far right —
              Figma: gap-5, outline outline-1 outline-offset-[-1px] outline-stone-500 */}
          <div className="hidden lg:flex flex-wrap items-center justify-between gap-5">
            <div className="flex flex-wrap items-center gap-5">
              {slide.cta_buttons.map((btn) => (
                <HeroOutlineBtn key={`${btn.label}-${btn.href}`} href={btn.href}>{btn.label}</HeroOutlineBtn>
              ))}
            </div>

            {hasMultipleSlides && !isFullBg && (
              <nav aria-label="Banner navigation" className="inline-flex items-center gap-4">
                <ArrowBtn dir="prev" onClick={prev} />
                <ArrowBtn dir="next" onClick={next} />
              </nav>
            )}
          </div>

          {isFullBg ? (
            /* Full-background mode: the media is already behind everything (see
               SlideBackgroundMedia above), so mobile just needs the nav arrows. */
            hasMultipleSlides && (
              <nav aria-label="Banner navigation" className="flex items-center gap-3 lg:hidden">
                <ArrowBtn dir="prev" onClick={prev} />
                <ArrowBtn dir="next" onClick={next} />
              </nav>
            )
          ) : (
            /* Mobile: hex video slider — bleeds past the right edge of the screen
                (Figma: 384px hex in a 384px frame, shifted right so ~9% overflows),
                clipped by the section's overflow-hidden. Nav arrows stay within the visible area. */
            <div className="relative mt-2 -mr-10 lg:hidden">
              <div className="w-[112%]">
                <HexSlider index={index} media={slide.media} title={titleText} />
              </div>
              {hasMultipleSlides && (
                <nav aria-label="Banner navigation" className="absolute right-[15%] bottom-2 inline-flex items-center gap-3">
                  <ArrowBtn dir="prev" onClick={prev} />
                  <ArrowBtn dir="next" onClick={next} />
                </nav>
              )}
            </div>
          )}

        </div>

        {/* Full-bg desktop: arrows pinned bottom-right, independent of the text/CTA group above. */}
        {isFullBg && hasMultipleSlides && (
          <nav aria-label="Banner navigation" className="hidden lg:inline-flex absolute z-30 items-center gap-4 right-[5.49%] bottom-[48px]">
            <ArrowBtn dir="prev" onClick={prev} />
            <ArrowBtn dir="next" onClick={next} />
          </nav>
        )}
      </div>
    </section>
  );
}

/* Figma: rounded-[100px], outline-1, outline-offset-[-1px], outline-stone-500,
   px-5 py-2.5, text-xs (12px), font-semibold, uppercase, leading-5 */
function HeroOutlineBtn({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center justify-center whitespace-nowrap text-center rounded-[100px] outline outline-1 outline-offset-[-1px] outline-stone-500 px-5 py-2.5 text-white hover:bg-white/5 transition-colors duration-150"
      style={{
        fontFamily: "'Montserrat', sans-serif",
        fontSize: 12,
        fontWeight: 600,
        lineHeight: "20px",
        textTransform: "uppercase",
      }}
    >
      {children}
    </Link>
  );
}

/* Full-background layout: media fills the whole canvas behind the text (no hexagon),
   with a dark gradient over it so the white title/body stay readable. */
function SlideBackgroundMedia({
  index,
  media,
  title,
  fadeIn = { opacity: 0 },
}: {
  index: number;
  media: Slide["media"];
  title: string;
  fadeIn?: { opacity: number } | false;
}) {
  return (
    <div className="absolute inset-0 z-0">
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={fadeIn}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeInOut" }}
          className="absolute inset-0"
        >
          {media.type === "video" ? (
            <VideoPlayer src={media.src} poster={videoPoster(media)} variant="dark" containerClassName="w-full h-full" />
          ) : (
            <>
              {media.mobileSrc && (
                <ImageView
                  src={media.mobileSrc}
                  alt={media.alt ?? title}
                  fill
                  priority={index === 0}
                  sizes="100vw"
                  containerClassName="w-full h-full md:hidden"
                />
              )}
              <ImageView
                src={media.src}
                alt={media.alt ?? title}
                fill
                priority={index === 0}
                sizes="100vw"
                containerClassName={media.mobileSrc ? "w-full h-full hidden md:block" : "w-full h-full"}
              />
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/10" />
    </div>
  );
}

/* Hexagon clip + video/image slider */
function HexSlider({
  index,
  media,
  title,
  fadeIn = { opacity: 0 },
}: {
  index: number;
  media: Slide["media"];
  title: string;
  fadeIn?: { opacity: number } | false;
}) {
  /* Unique per instance — this component renders twice (desktop + mobile),
     and SVG id references break when the defining element sits in a
     display:none subtree, so duplicate ids must be avoided. */
  const uid = useId();
  const clipId = `hex-clip-bb-${uid}`;
  const gradId = `hex-stroke-grad-${uid}`;

  return (
    /* Scales to the parent's width; the clip-path (objectBoundingBox) and stroke
       SVG (viewBox) scale with it. */
    <div style={{ width: "100%", aspectRatio: `${HEX_W} / ${HEX_H}`, position: "relative" }}>

      {/* Declares clip path in normalised 0–1 coords — scales with container */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={HEX_PATH_BB} />
          </clipPath>
        </defs>
      </svg>

      {/* Video clipped to hex shape */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          clipPath: `url(#${clipId})`,
          background: "#0D0D0D",
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={fadeIn}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeInOut" }}
            style={{ position: "absolute", inset: 0 }}
          >
            {media.type === "video" ? (
              <VideoPlayer
                src={media.src}
                poster={videoPoster(media)}
                variant="dark"
                containerClassName="w-full h-full"
              />
            ) : (
              <>
                {media.mobileSrc && (
                  <ImageView
                    src={media.mobileSrc}
                    alt={media.alt ?? title}
                    fill
                    priority={index === 0}
                    sizes="(max-width: 768px) 100vw, 60vw"
                    containerClassName="w-full h-full md:hidden"
                  />
                )}
                <ImageView
                  src={media.src}
                  alt={media.alt ?? title}
                  fill
                  priority={index === 0}
                  sizes="(max-width: 768px) 100vw, 60vw"
                  containerClassName={media.mobileSrc ? "w-full h-full hidden md:block" : "w-full h-full"}
                />
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Gradient left-edge stroke */}
      <svg
        viewBox="0 0 577 496"
        width="100%"
        height="100%"
        xmlns="http://www.w3.org/2000/svg"
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="496" gradientUnits="userSpaceOnUse">
            <stop offset="0%"   stopColor="#FF9A00" />
            <stop offset="45%"  stopColor="#F03900" />
            <stop offset="100%" stopColor="#950000" />
          </linearGradient>
        </defs>
        <path
          d={HEX_LEFT_EDGE}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

    </div>
  );
}
