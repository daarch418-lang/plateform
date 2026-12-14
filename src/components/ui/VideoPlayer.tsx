"use client";

import Image from "next/image";
import { useRef, useState } from "react";

export type PlayerVideo = { title: string; description?: string; src: string; poster?: string | null; subtitlesSrc?: string | null; credit?: string | null };

export function VideoPlayer({ video, aspect = "aspect-video", showMeta = true }: { video: PlayerVideo; aspect?: string; showMeta?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  const fullscreen = () => {
    const el = ref.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!el) return;
    if (el.requestFullscreen) el.requestFullscreen();
    else el.webkitEnterFullscreen?.(); // iOS Safari
  };

  return (
    <figure className="group">
      <div className={`relative ${aspect} w-full overflow-hidden bg-ink`}>
        {playing ? (
          <video ref={ref} className="absolute inset-0 h-full w-full object-cover" controls autoPlay playsInline preload="metadata" poster={video.poster ?? undefined}>
            <source src={video.src} type={video.src.endsWith(".webm") ? "video/webm" : "video/mp4"} />
            {video.subtitlesSrc && <track kind="subtitles" src={video.subtitlesSrc} srcLang="en" label="English" default />}
            Your browser does not support embedded video.
          </video>
        ) : (
          <button type="button" onClick={() => setPlaying(true)} className="absolute inset-0 h-full w-full text-left" aria-label={`Play video: ${video.title}`}>
            {video.poster && <Image src={video.poster} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}
            <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
            <span className="absolute left-5 bottom-5 sm:left-7 sm:bottom-7 flex items-center gap-4">
              <span className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center bg-brand-yellow transition-transform group-hover:scale-105">
                <svg viewBox="0 0 24 24" className="h-5 w-5 translate-x-[1px]" fill="#111"><path d="M7 4.5v15l12-7.5z" /></svg>
              </span>
              {showMeta && <span className="text-white text-[15px] font-semibold max-w-[16rem] leading-snug">{video.title}</span>}
            </span>
          </button>
        )}
        {playing && (
          <button onClick={fullscreen} className="absolute right-3 top-3 bg-ink/70 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-brand-yellow hover:text-ink">
            Full screen
          </button>
        )}
      </div>
      {showMeta && (video.description || video.credit) && (
        <figcaption className="mt-4">
          {video.description && <p className="text-[14px] leading-relaxed text-ink/70">{video.description}</p>}
          {video.credit && <p className="mt-1 text-[11px] text-mute">{video.credit}</p>}
        </figcaption>
      )}
    </figure>
  );
}
