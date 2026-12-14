"use client";
import { useActionState } from "react";
import { saveAbout, saveProfile, saveTestimonial } from "../_actions/content";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";
import type { About, Profile } from "@/lib/settings";

const PROFILE_FIELDS: [keyof Profile, string, string?][] = [
  ["brandName", "Brand name"], ["legalName", "Registered legal name"], ["tagline", "Tagline"], ["email", "Business email"], ["phone", "Main telephone"],
  ["supportEmail", "Support email"], ["supportPhone", "Support telephone"], ["addressLine1", "Office address line 1"], ["addressLine2", "Address line 2"], ["city", "City"], ["state", "State"], ["postalCode", "ZIP code"], ["country", "Country"],
  ["hours", "Business hours", "e.g. Mon–Fri 8:00am–6:00pm ET"], ["mapLat", "Map latitude", "Shows a map on the contact page"], ["mapLon", "Map longitude"],
  ["usdotNumber", "USDOT number", "Only if issued to your company"], ["mcNumber", "FMCSA MC number", "Only if issued to your company"], ["fmcOtiNumber", "FMC OTI license no.", "Only if licensed"],
  ["linkedin", "LinkedIn URL"], ["instagram", "Instagram URL"], ["x", "X URL"],
];

export function ProfileForm({ p, canEdit }: { p: Profile; canEdit: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(saveProfile, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <fieldset disabled={!canEdit} className="contents">
        {PROFILE_FIELDS.map(([k, label, hint]) => <Field key={k} label={label} name={k} hint={hint}><input id={k} name={k} defaultValue={p[k]} className="input" /></Field>)}
      </fieldset>
      <p className="sm:col-span-2 text-[12px] text-mute">Every field shown on the public site must be accurate and verifiable. Leave a field blank to hide it.</p>
      {canEdit && <div className="sm:col-span-2"><Submit pendingText="Saving…">Save company profile</Submit></div>}
    </form>
  );
}

export function AboutForm({ a }: { a: About }) {
  const [state, action] = useActionState<FormState, FormData>(saveAbout, undefined);
  return (
    <form action={action} className="grid gap-4">
      <FormMessage state={state} />
      <Field label="Company background" name="background" hint="Separate paragraphs with a blank line. Hidden if empty."><textarea id="background" name="background" rows={6} defaultValue={a.background} className="input" /></Field>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Mission" name="mission"><textarea id="mission" name="mission" rows={4} defaultValue={a.mission} className="input" /></Field>
        <Field label="Vision" name="vision"><textarea id="vision" name="vision" rows={4} defaultValue={a.vision} className="input" /></Field>
        <Field label="Operational philosophy" name="philosophy"><textarea id="philosophy" name="philosophy" rows={4} defaultValue={a.philosophy} className="input" /></Field>
      </div>
      <Field label="Security commitments" name="securityCommitments" hint="Describe only measures actually in place. One per line."><textarea id="securityCommitments" name="securityCommitments" rows={4} defaultValue={a.securityCommitments} className="input" /></Field>
      <Field label="Capabilities (one per line)" name="capabilities"><textarea id="capabilities" name="capabilities" rows={5} defaultValue={a.capabilities.join("\n")} className="input" /></Field>
      <Field label="Homepage key figures — Value | label (up to 2, one per line)" name="figures" hint="Only figures the company can substantiate, e.g. “1,250 | Shipments handled in 2026” or “2009 | Operating since”. Leave empty to show service facts instead."><textarea id="figures" name="figures" rows={3} defaultValue={a.figures.map((f) => `${f.value} | ${f.label}`).join("\n")} className="input" /></Field>
      <Field label="Coverage — Region | lanes (one per line)" name="coverage"><textarea id="coverage" name="coverage" rows={5} defaultValue={a.coverage.map((c) => `${c.region} | ${c.lanes}`).join("\n")} className="input" /></Field>
      <Field label="History — Year | event (one per line)" name="history"><textarea id="history" name="history" rows={4} defaultValue={a.history.map((h) => `${h.year} | ${h.text}`).join("\n")} className="input" /></Field>
      <Field label="Management — Name | Title | Short bio | Photo URL (one per line)" name="team"><textarea id="team" name="team" rows={4} defaultValue={a.team.map((t) => [t.name, t.title, t.bio, t.photo].join(" | ")).join("\n")} className="input" /></Field>
      <div><Submit pendingText="Saving…">Save website content</Submit></div>
    </form>
  );
}

export function TestimonialForm() {
  const [state, action] = useActionState<FormState, FormData>(saveTestimonial, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <div className="sm:col-span-2"><Field label="Quote (client's exact words)" name="quote"><textarea id="quote" name="quote" rows={3} className="input" required /></Field></div>
      <Field label="Author" name="author"><input id="author" name="author" className="input" required /></Field>
      <Field label="Company" name="company"><input id="company" name="company" className="input" /></Field>
      <label className="sm:col-span-2 flex gap-2 text-[13px]"><input type="checkbox" name="consent" className="accent-ink" required /> The client gave written consent to publish this testimonial, and the consent is on file.</label>
      <label className="flex gap-2 text-[13px]"><input type="checkbox" name="publish" className="accent-ink" /> Publish on homepage</label>
      <div className="sm:col-span-2"><Submit className="btn-outline-dark btn-sm" pendingText="Saving…">Add testimonial</Submit></div>
    </form>
  );
}
