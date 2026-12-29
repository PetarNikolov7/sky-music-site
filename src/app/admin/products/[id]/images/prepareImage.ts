import sharp from "sharp";
import { acceptedTypes, MAX_IMAGE_EDGE, MAX_UPLOAD_BYTES } from "./imagePolicy";

// Only decoded raster images are accepted. Export with metadata stripped and a bounded size.
export async function prepareProductImage(file: File) {
  if (!acceptedTypes.includes(file.type) || file.size < 1 || file.size > MAX_UPLOAD_BYTES) throw new Error("Невалиден размер или формат.");
  const input = Buffer.from(await file.arrayBuffer());
  const source = sharp(input, { limitInputPixels: 16_000_000, failOn: "error" });
  const metadata = await source.metadata();
  if (!["jpeg", "png", "webp"].includes(metadata.format ?? "") || (metadata.pages ?? 1) !== 1) throw new Error("Позволени са само статични снимки.");
  let result = await source.rotate().resize({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: "inside", withoutEnlargement: true }).webp({quality:82}).toBuffer();
  if (result.length > MAX_UPLOAD_BYTES) result = await sharp(result).resize({width:1280,height:1280,fit:"inside",withoutEnlargement:true}).webp({quality:72}).toBuffer();
  if (result.length > MAX_UPLOAD_BYTES) throw new Error("Снимката е прекалено голяма след оптимизация.");
  return result;
}
