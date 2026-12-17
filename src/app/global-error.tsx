"use client";

/** Last-resort error screen (when the root layout itself fails). Kept dependency-free. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-US">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#111", color: "#fff", minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <div style={{ maxWidth: 480, padding: 24, textAlign: "center" }}>
          <div style={{ width: 40, height: 6, background: "#F5D329", margin: "0 auto 24px" }} />
          <h1 style={{ fontSize: 28, fontWeight: 500 }}>We&apos;ll be right back.</h1>
          <p style={{ color: "rgba(255,255,255,.65)", lineHeight: 1.6 }}>The site hit an unexpected problem. Please try again in a moment.</p>
          {error.digest && <p style={{ fontFamily: "monospace", fontSize: 13, color: "#858585" }}>Reference: {error.digest}</p>}
          <button onClick={reset} style={{ marginTop: 16, background: "#F5D329", color: "#111", border: 0, padding: "12px 24px", fontWeight: 600, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
