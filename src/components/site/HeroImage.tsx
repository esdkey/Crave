"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import type { Locale } from "@/app/[lang]/dictionaries";

// Matches Tailwind's `md` breakpoint: below this the mobile image is used.
const MOBILE_QUERY = "(max-width: 767px)";

function subscribeMobile(onChange: () => void) {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function isMobileNow() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

// Server snapshot: assume desktop during SSR/hydration, then the client
// store updates to the real viewport right after mount.
function isMobileOnServer() {
  return false;
}

/**
 * Hero background image, picked by viewport and language: mobile first
 * (any language), then the Arabic or English image on larger screens.
 * On mobile it renders as a block at the top of the hero (the headline
 * stacks below it); on md+ screens it fills the hero behind the text.
 */
export function HeroImage({ lang }: { lang: Locale }) {
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    isMobileNow,
    isMobileOnServer,
  );

  const src = isMobile
    ? "/backgroundMob.jpg"
    : lang === "ar"
      ? "/background2.jpg"
      : "/background1.jpg";

  return (
    <div className="relative h-[38vh] w-full shrink-0 overflow-hidden md:absolute md:inset-0 md:h-full">
      <Image
        key={src}
        src={src}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
    </div>
  );
}
