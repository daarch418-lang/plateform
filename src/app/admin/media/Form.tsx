"use client";
import { useActionState } from "react";
import { uploadVideo, uploadSiteImage } from "../_actions/content";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";
import { DirectFileInput } from "@/components/ui/DirectFileInput";

export const PLACEMENT_LABEL: Record<string, string> = { HOME_INTRO: "Homepage introduction", OPERATIONS: "Shipping operations", PORT: "Port & container operations (also homepage hero background)", WAREHOUSE: "Warehouse & vault", MISSION: "Company mission", CUSTOMER_INFO: "Customer information", PORTAL: "Portal only (private)" };

export function VideoUpload() {
  const [state, action] = useActionState<FormState, FormData>(uploadVideo, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <Field label="Title" name="title"><input id="title" name="title" className="input" required /></Field>
      <Field label="Category" name="placement"><select id="placement" name="placement" className="input">{Object.entries(PLACEMENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <div className="sm:col-span-2"><Field label="Description" name="description"><textarea id="description" name="description" rows={2} className="input" /></Field></div>
      <Field label="Video file (MP4/WebM, max 200 MB)" name="video" hint="Encode as H.264 MP4, 1080p or 720p, for fast streaming."><DirectFileInput id="video" name="video" kind="video" accept="video/mp4,video/webm" className="block text-[13px]" required /></Field>
      <Field label="Thumbnail (JPG/PNG/WebP)" name="poster"><DirectFileInput id="poster" name="poster" kind="poster" accept="image/jpeg,image/png,image/webp" className="block text-[13px]" /></Field>
      <Field label="Subtitles (WebVTT .vtt, optional)" name="subtitles"><DirectFileInput id="subtitles" name="subtitles" kind="subtitles" accept=".vtt,text/vtt" className="block text-[13px]" /></Field>
      <Field label="Licence / credit line" name="credit" hint="Required for stock footage, e.g. “Footage: Name / Pexels”."><input id="credit" name="credit" className="input" /></Field>
      <Field label="Sort order" name="sortOrder"><input id="sortOrder" name="sortOrder" type="number" defaultValue={0} className="input" /></Field>
      <p className="sm:col-span-2 text-[12px] text-mute">Upload only original footage or footage you are licensed to use.</p>
      <div className="sm:col-span-2"><Submit pendingText="Saving… this can take a moment">Upload video</Submit></div>
    </form>
  );
}

export function SiteImageSlot({ slot, label, src, custom, onReset }: { slot: string; label: string; src: string; custom: boolean; onReset: (fd: FormData) => Promise<void> }) {
  const [state, action] = useActionState<FormState, FormData>(uploadSiteImage, undefined);
  return (
    <div className="bg-white border border-ink/10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover bg-paper-grey" />
      <div className="p-4 space-y-3">
        <p className="text-[13px] font-semibold leading-snug">{label}</p>
        <p className="text-[11px] uppercase tracking-wider text-mute">{custom ? "Company upload" : "Licensed stock photo (default)"}</p>
        <form action={action} className="space-y-2">
          <FormMessage state={state} />
          <input type="hidden" name="slot" value={slot} />
          <DirectFileInput name="image" kind="siteImage" accept="image/jpeg,image/png,image/webp" aria-label={`New image for ${label}`} className="block w-full text-[12px]" required />
          <input name="credit" className="input h-8 text-[12px]" placeholder="Credit / licence (optional)" aria-label="Credit or licence" />
          <div className="flex gap-2">
            <Submit pendingText="Uploading…">Replace</Submit>
            {custom && <button formAction={onReset} formNoValidate className="btn-outline-dark btn-sm">Use default</button>}
          </div>
        </form>
      </div>
    </div>
  );
}
