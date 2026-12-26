import sharp from "sharp";
import { imageOptions, maxImageBytes, type ImageKind } from "./image-options";
import { HttpError } from "./http";

export async function optimizeImage(bytes: Buffer, kind: ImageKind) {
  const { size, quality } = imageOptions[kind];
  try {
    const image = sharp(bytes, {
      limitInputPixels: 40_000_000,
      failOn: "warning",
    });
    const meta = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format))
      throw new HttpError(400, "Usa una imagen JPEG, PNG o WebP.");
    // Avoid a second lossy encoding for small, clean browser-generated WebP files.
    if (
      meta.format === "webp" &&
      meta.width <= size &&
      meta.height <= size &&
      !meta.exif &&
      !meta.icc &&
      !meta.xmp &&
      !meta.iptc &&
      !meta.orientation &&
      (meta.pages ?? 1) === 1 &&
      bytes.length <= size * size * 0.45 &&
      bytes.readUInt32LE(4) + 8 === bytes.length
    ) {
      await image.raw().toBuffer();
      return bytes;
    }
    const result = await image
      .rotate()
      .resize(size, size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality, effort: 4 })
      .toBuffer();
    if (result.length > maxImageBytes)
      throw new HttpError(413, "La imagen optimizada supera los 5 MB.");
    return result;
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(
      400,
      "No se pudo leer la imagen. Usa un JPEG, PNG o WebP válido de hasta 40 megapíxeles.",
    );
  }
}
