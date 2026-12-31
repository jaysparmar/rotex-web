"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { IoClose } from "react-icons/io5";
import { isSafePopupLink, popupShowsOn } from "@/lib/popup";

const OPEN_DELAY_MS = 800;

// A changed image counts as a new popup, so returning visitors see it again.
const seenKey = (p: PrismaJson.SitePopupData) => `popup-seen:${p.id}:${p.image.src}`;

/** Shows the first popup that targets the current page. */
export function SitePopup({ popups }: { popups: PrismaJson.SitePopupData[] }) {
  const pathname = usePathname();
  const popupRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<{ popup: PrismaJson.SitePopupData; path: string } | null>(null);

  useEffect(() => {
    const popup = popups.find(
      (p) =>
        p.image.src &&
        popupShowsOn(p, pathname) &&
        !(p.frequency === "session" && sessionStorage.getItem(seenKey(p)))
    );
    if (!popup) return;

    // Open only once the image has loaded: no empty box, and nothing at all if it is broken.
    let cancelled = false;
    const timer = setTimeout(() => {
      const image = new Image();
      image.onload = () => {
        if (cancelled) return;
        if (popup.frequency === "session") sessionStorage.setItem(seenKey(popup), "1");
        setShown({ popup, path: pathname });
      };
      image.src = popup.image.src;
    }, OPEN_DELAY_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      setShown(null);
    };
  }, [popups, pathname]);

  if (!shown || shown.path !== pathname) return null;

  const { popup } = shown;
  const close = () => setShown(null);
  const image = (
    // eslint-disable-next-line @next/next/no-img-element -- admin-supplied URL, any host
    <img
      src={popup.image.src}
      alt={popup.image.alt || popup.name}
      className="block max-h-[80svh] w-auto max-w-full rounded-xl"
    />
  );

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && close()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-[70] bg-black/60" />
        {/* Focus the box itself, so the image link does not open with a focus ring. */}
        <DialogPrimitive.Popup ref={popupRef} initialFocus={popupRef} className="fixed top-1/2 left-1/2 z-[70] w-max max-w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 outline-none">
          <DialogPrimitive.Title className="sr-only">{popup.name || "Announcement"}</DialogPrimitive.Title>
          {popup.link && isSafePopupLink(popup.link) ? (
            <a
              href={popup.link}
              target={popup.newTab ? "_blank" : undefined}
              rel={popup.newTab ? "noopener noreferrer" : undefined}
              onClick={close}
            >
              {image}
            </a>
          ) : (
            image
          )}
          <DialogPrimitive.Close
            aria-label="Close popup"
            className="absolute -top-3 -right-3 flex size-9 items-center justify-center rounded-full bg-white text-stone-900 shadow-lg hover:text-[#EF3E23]"
          >
            <IoClose size={20} />
          </DialogPrimitive.Close>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
