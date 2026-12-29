export type QuickPriceUpdate = { id: string; previous: string; next: string; currency: "EUR" | "BGN"; version: string };

export function normalizePrice(value: unknown, allowZero = false): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const match = String(value).trim().match(/^(\d{1,10})(?:[.,](\d{1,2}))?$/);
  if (!match) return null;
  const whole = match[1].replace(/^0+(?=\d)/, "");
  const cents = (match[2] ?? "").padEnd(2, "0");
  if (!allowZero && whole === "0" && cents === "00") return null;
  return whole + "." + cents;
}
export function parseQuickPrice(form: FormData): QuickPriceUpdate | null {
  const id = form.get("product_id");
  const currency = form.get("currency");
  const version = form.get("version");
  const previous = normalizePrice(form.get("previous_price"), true);
  const next = normalizePrice(form.get("new_price"));
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  if (currency !== "EUR" && currency !== "BGN") return null;
  if (typeof version !== "string" || version.length > 40 || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(version) || !Number.isFinite(Date.parse(version))) return null;
  if (!previous || !next) return null;
  return { id, previous, next, currency, version };
}
