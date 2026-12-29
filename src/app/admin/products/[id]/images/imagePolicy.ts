export const MAX_INPUT_BYTES = 20 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 740 * 1024;
export const MAX_IMAGE_EDGE = 1600;
export const MAX_BATCH = 12;
export const MAX_ORDER = 1_000_000;
export const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];
export const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function parseOrder(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{1,7}$/.test(value)) return null;
  const n = Number(value);
  return n <= MAX_ORDER ? n : null;
}
export function scaledDimensions(width: number, height: number, edge = MAX_IMAGE_EDGE) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) throw new Error("Невалидни размери на снимката.");
  const ratio = Math.min(1, edge / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}
