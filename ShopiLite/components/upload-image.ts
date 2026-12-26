import { api } from "./common";
import {
  imageOptions,
  maxImageBytes,
  type ImageKind,
} from "@/lib/image-options";

async function compress(file: File, kind: ImageKind) {
  if (typeof createImageBitmap === "undefined") return file;
  const bitmap = await createImageBitmap(file);
  try {
    const { size, quality } = imageOptions[kind];
    const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.type === "image/webp") return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality / 100),
    );
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size)
      return file;
    return new File([blob], "imagen.webp", { type: blob.type });
  } finally {
    bitmap.close();
  }
}

export async function uploadImage(file: File, kind: ImageKind) {
  if (file.size > maxImageBytes)
    throw new Error("Selecciona una imagen de hasta 5 MB.");
  const form = new FormData();
  form.append("kind", kind);
  form.append("file", await compress(file, kind).catch(() => file));
  return api<{ url: string }>("/api/upload", "POST", form);
}
