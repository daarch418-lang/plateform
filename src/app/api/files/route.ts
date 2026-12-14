import { NextResponse, type NextRequest } from "next/server";
import { readLocal, verifyLocalSignature } from "@/lib/storage";

const TYPES: Record<string, string> = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", webp: "image/webp", mp4: "video/mp4", webm: "video/webm", vtt: "text/vtt" };

/** Development/local storage only: serves files under ./storage when the HMAC-signed link is valid. */
export async function GET(req: NextRequest) {
  const v = verifyLocalSignature(req.nextUrl.searchParams);
  if (!v) return new NextResponse("Link expired or invalid", { status: 403 });
  try {
    const buf = await readLocal(v.key);
    const ext = v.key.split(".").pop() ?? "";
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "Content-Disposition": `${v.inline ? "inline" : "attachment"}; filename="${v.name.replace(/[^\w.\- ]/g, "_")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
