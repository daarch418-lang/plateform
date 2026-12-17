"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LogoMark } from "@/components/site/Logo";

/** Shown when a page fails unexpectedly. Details stay in the server log; visitors see only a reference. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main id="main" className="grid min-h-[70vh] place-items-center bg-paper-grey px-6 py-20">
      <div className="max-w-lg text-center">
        <LogoMark className="mx-auto h-10 w-10 text-ink" />
        <h1 className="mt-8 text-[32px] font-medium tracking-tight">Something went wrong on our side.</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-ink/70">Please try again. If the problem continues, contact us and quote the reference below so our team can find it.</p>
        {error.digest && <p className="mt-4 font-mono text-[13px] text-mute">Reference: {error.digest}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button onClick={reset} className="btn-dark">Try again</button>
          <Link href="/" className="btn-outline-dark">Home</Link>
          <Link href="/contact" className="btn-outline-dark">Contact us</Link>
        </div>
      </div>
    </main>
  );
}
