/** Normalize only public courier selection data and keep order references consistent. */
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function text(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}
function first(...values: unknown[]): string { return values.map(text).find(Boolean) || ""; }
function locationName(value: unknown): string { return first(value, record(value).name, record(value).nameBg); }
function decode(value: unknown): Record<string, unknown> {
  if (typeof value === "string") { try { return record(JSON.parse(value)); } catch { return {}; } }
  return record(value);
}
function structuredStreet(address: Record<string, unknown>): string {
  const street = first(address.streetName, address.street, record(address.street).name);
  const quarter = first(address.quarterName, address.quarter, record(address.quarter).name);
  const number = first(address.streetNo, address.streetNumber, address.num, address.number);
  const block = first(address.blockNo, address.block);
  return [quarter && [first(address.quarterType), quarter].filter(Boolean).join(" "),
    street && [first(address.streetType), street, number && `№ ${number}`].filter(Boolean).join(" "),
    block && `бл. ${block}`, first(address.addressNote, address.other)].filter(Boolean).join(", ");
}
export function normalizeCourierOffice(value: unknown, provider: "econt" | "speedy") {
  const root = decode(value);
  const office = decode(provider === "speedy" ? root.returnedOfficeJsonObject ?? root.office ?? root.selectedOffice ?? root.speedyOffice ?? root.officeData ?? root.data ?? root : root.office ?? root.selectedOffice ?? root.econtOffice ?? root.officeData ?? root.data ?? root);
  const address = record(office.address);
  const officeId = provider === "speedy" ? first(office.officeId, office.officeCode, office.code, office.id) : first(office.code, office.officeCode, office.id);
  if (!officeId) return null;
  const officeName = first(office.name, office.officeName);
  // Prefer the provider's complete address strings to abbreviated street labels.
  const officeAddress = first(office.fullAddress, office.fullAddressString, address.fullAddressString, address.fullAddress, office.localAddressString, address.localAddressString, office.address, address.addressLine, address.address, address.text, structuredStreet(address), address.name, address.label);
  const officeCity = first(office.siteName, office.cityName, address.siteName, address.cityName,
    locationName(office.city), locationName(address.city), locationName(office.site), locationName(address.site), locationName(address.resultSite));
  return {officeId, officeName, officeAddress, officeCity};
}

export function linkedProductSlug(product: string, originalName: string, originalSlug: string): string {
  return originalName.trim() && product.trim() === originalName.trim() ? originalSlug : "";
}
export function requestHrefForProduct(productName: string | null, productSlug: string | null): string {
  if (!productName?.trim()) return "/request";
  const params = new URLSearchParams({product: productName.trim()});
  if (productSlug?.trim()) params.set("productSlug", productSlug.trim());
  return `/request?${params.toString()}`;
}
