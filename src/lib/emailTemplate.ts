import "server-only";

/**
 * Wraps a plain-text email in the brand's HTML layout. Every email keeps its plain-text version too.
 * A line that is only a URL becomes a yellow button; the label is chosen from the link's destination.
 * Table-based with inline styles so it renders in Gmail, Outlook and Apple Mail.
 */
export type EmailBrand = { name: string; phone?: string; email?: string; appUrl: string };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function buttonLabel(url: string): string {
  const p = (() => { try { return new URL(url).pathname; } catch { return ""; } })();
  if (p.startsWith("/verify-email/confirm")) return "Confirm email address";
  if (p.startsWith("/reset-password")) return "Set your password";
  if (p.startsWith("/forgot-password")) return "Reset your password";
  if (p.startsWith("/portal/shipments")) return "View shipment";
  if (p.startsWith("/portal/quotes")) return "View quotation";
  if (p.startsWith("/portal/invoices")) return "View invoice";
  if (p.startsWith("/portal/support")) return "View conversation";
  if (p.startsWith("/admin/security")) return "Review in Security";
  return "Open";
}

const linkify = (s: string) => esc(s).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#111111;text-decoration:underline;">${u}</a>`);

export function renderEmail(subject: string, text: string, brand: EmailBrand): string {
  const blocks = text.trim().split(/\n{2,}/);
  const body = blocks.map((block) => {
    const lines = block.split("\n");
    return lines.map((line) => {
      const t = line.trim();
      if (/^https?:\/\/\S+$/.test(t)) {
        return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 10px;"><tr><td style="background:#F5D329;">
          <a href="${esc(t)}" style="display:inline-block;padding:14px 28px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#111111;text-decoration:none;">${buttonLabel(t)} &rarr;</a>
        </td></tr></table>
        <p style="margin:0 0 6px;font-size:12px;line-height:18px;color:#858585;">If the button doesn&rsquo;t work, copy this link into your browser:<br><span style="word-break:break-all;">${esc(t)}</span></p>`;
      }
      return `<p style="margin:0 0 4px;font-size:15px;line-height:24px;color:#333333;">${linkify(line)}</p>`;
    }).join("").replace(/<\/p><p style="margin:0 0 4px;/g, '</p><p style="margin:0 0 4px;') + '<div style="height:14px;line-height:14px;">&nbsp;</div>';
  }).join("");

  const contact = [brand.phone && `<a href="tel:${esc(brand.phone.replace(/[^\d+]/g, ""))}" style="color:#BBBBBB;text-decoration:none;">${esc(brand.phone)}</a>`, brand.email && `<a href="mailto:${esc(brand.email)}" style="color:#BBBBBB;text-decoration:none;">${esc(brand.email)}</a>`].filter(Boolean).join(" &nbsp;·&nbsp; ");

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#F4F4F4;font-family:Manrope,'Helvetica Neue',Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F4F4;"><tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
    <tr><td style="background:#111111;padding:24px 32px;">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="width:9px;height:22px;background:#F5D329;"></td><td style="width:4px;"></td><td style="width:9px;height:22px;background:#FFFFFF;"></td>
        <td style="padding-left:12px;font-size:17px;font-weight:700;color:#FFFFFF;letter-spacing:-.01em;">${esc(brand.name)}</td>
      </tr></table>
    </td></tr>
    <tr><td style="height:4px;background:#F5D329;line-height:4px;font-size:0;">&nbsp;</td></tr>
    <tr><td style="background:#FFFFFF;padding:36px 32px 22px;">
      <h1 style="margin:0 0 22px;font-size:22px;line-height:30px;font-weight:600;color:#111111;">${esc(subject)}</h1>
      ${body}
    </td></tr>
    <tr><td style="background:#111111;padding:22px 32px;font-size:12px;line-height:20px;color:#BBBBBB;">
      <span style="color:#FFFFFF;font-weight:600;">${esc(brand.name)}</span><br>
      ${contact ? contact + "<br>" : ""}
      <a href="${esc(brand.appUrl)}" style="color:#F5D329;text-decoration:none;">${esc(brand.appUrl.replace(/^https?:\/\//, ""))}</a>
    </td></tr>
    <tr><td style="padding:16px 32px;font-size:11px;line-height:17px;color:#858585;text-align:center;">This is an automated message from ${esc(brand.name)}. Please do not share links from this email.</td></tr>
  </table>
</td></tr></table></body></html>`;
}
