// Pure helpers (no framework imports) so they can be unit tested.
export function safeNext(n: unknown, fallback = "/dashboard"): string {
  return typeof n === "string" && n.startsWith("/") && !n.startsWith("//") && !n.includes("\\") ? n : fallback;
}
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export function checkEvidence(size: number, type: string): string | null {
  if (size > MAX_UPLOAD_BYTES) return "Evidence file must be 4 MB or smaller.";
  if (!["image/jpeg", "image/png", "application/pdf"].includes(type)) return "Evidence must be a JPG, PNG or PDF.";
  return null;
}
export function priceToMinor(v: string): number | null {
  if (!/^\d*(\.\d{1,2})?$/.test(v) || v === "" || v === ".") return null;
  return Math.round(parseFloat(v) * 100);
}
export function splitLines(v: string): string[] { return v.split("\n").map((x) => x.trim()).filter(Boolean); }
export function progressPercent(done: number, total: number): number { return total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0; }
// Lessons are saved in full. Anything longer than this is REFUSED with a message, never silently cut.
export const MAX_LESSON_CHARS = 400_000;
