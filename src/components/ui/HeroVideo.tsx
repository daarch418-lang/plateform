"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/** Muted, looping background video with an image fallback (also used when the user prefers reduced motion or on save-data). */
export function HeroVideo({ src, poster, alt }: { src?: string | null; poster: string; alt: string }) {
  const [useVideo, setUseVideo] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setUseVideo(!!src && !reduce && !saveData);
  }, [src]);
  return (
    <>
      <Image src={poster} alt={alt} fill priority unoptimized={poster.startsWith("/api/")} sizes="100vw" className="object-cover" />
      {useVideo && src && (
        <video className="absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline preload="auto" poster={poster} aria-hidden="true">
          <source src={src} type="video/mp4" />
        </video>
      )}
    </>
  );
}
