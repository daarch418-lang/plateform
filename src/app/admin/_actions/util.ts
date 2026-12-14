export const s = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};
export const opt = (fd: FormData, k: string) => s(fd, k) || undefined;
export const optDate = (fd: FormData, k: string) => {
  const v = s(fd, k);
  if (!v) return undefined;
  const d = new Date(v);
  return isNaN(d.getTime()) ? undefined : d;
};
export const cents = (fd: FormData, k: string) => {
  const v = s(fd, k).replace(/[$,\s]/g, "");
  if (!v) return undefined;
  const n = Math.round(Number(v) * 100);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};
