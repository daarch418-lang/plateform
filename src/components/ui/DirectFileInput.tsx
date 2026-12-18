"use client";
import { useRef, useState } from "react";
import { requestUpload } from "@/app/admin/_actions/uploads";

type Kind = "video" | "poster" | "subtitles" | "siteImage" | "document";

const EXT_TYPES: Record<string, string> = { vtt: "text/vtt", pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", mp4: "video/mp4", webm: "video/webm" };

/**
 * File field that, when the site stores files in an S3 bucket, uploads the chosen file straight to the bucket
 * with a short-lived signed link and submits only a verified ticket with the form. This keeps large files
 * (videos up to 200 MB) off the application server, whose requests are size-limited on Vercel.
 * Without a bucket (local development) or without JavaScript it behaves like a normal file input.
 * The admin layout marks direct mode with <meta name="direct-uploads">, so nothing waits on the server in local mode.
 */
export function DirectFileInput({ name, kind, id, accept, required, className, "aria-label": ariaLabel }: {
  name: string; kind: Kind; id?: string; accept?: string; required?: boolean; className?: string; "aria-label"?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [direct, setDirect] = useState(false);
  const [ticket, setTicket] = useState("");
  const [fileName, setFileName] = useState("");
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);

  const fail = (text: string) => {
    input.current?.setCustomValidity(text);
    setTicket("");
    setStatus({ text, error: true });
  };

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.currentTarget;
    const file = el.files?.[0];
    el.setCustomValidity("");
    setTicket("");
    setStatus(null);
    if (!file) { setDirect(false); return; }
    if (!document.querySelector('meta[name="direct-uploads"]')) return; // files travel with the form

    const mime = file.type || EXT_TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""] || "application/octet-stream";
    el.setCustomValidity("Please wait for the upload to finish.");
    setStatus({ text: "Preparing upload…" });
    let res;
    try { res = await requestUpload(kind, file.size, mime); } catch { return fail("Could not start the upload. Please try again."); }
    if ("error" in res) return fail(res.error);
    if (res.mode === "form") { el.setCustomValidity(""); setDirect(false); setStatus(null); return; }

    setDirect(true);
    setFileName(file.name);
    const ok = await new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", res.url);
      for (const [h, v] of Object.entries(res.headers)) xhr.setRequestHeader(h, v);
      xhr.upload.onprogress = (p) => { if (p.lengthComputable) setStatus({ text: `Uploading… ${Math.round((p.loaded / p.total) * 100)}%` }); };
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
      xhr.onerror = () => resolve(false);
      xhr.send(file);
    });
    if (input.current?.files?.[0] !== file) return; // a different file was chosen meanwhile
    if (!ok) return fail("The upload failed. Please check your connection and choose the file again.");
    el.setCustomValidity("");
    setTicket(res.ticket);
    setStatus({ text: "Uploaded ✓ — now submit the form." });
  }

  return (
    <div className="space-y-1">
      <input ref={input} id={id} name={direct ? undefined : name} type="file" accept={accept} required={required} aria-label={ariaLabel} className={className} onChange={onChange} />
      {direct && ticket && <><input type="hidden" name={`${name}__upload`} value={ticket} /><input type="hidden" name={`${name}__name`} value={fileName} /></>}
      {status && <p role={status.error ? "alert" : "status"} className={`text-[12px] ${status.error ? "text-red-700" : "text-mute"}`}>{status.text}</p>}
    </div>
  );
}
