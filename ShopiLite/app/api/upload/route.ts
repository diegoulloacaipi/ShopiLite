import { optimizeImage } from "@/lib/optimize-image";
import { maxImageBytes } from "@/lib/image-options";
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { adminGuard, fail, HttpError } from "@/lib/http";
export async function POST(req: Request) {
  try {
    await adminGuard(req, true);
    if (Number(req.headers.get("content-length") || 0) > 6 * 1024 * 1024)
      throw new HttpError(413, "Máximo 5 MB.");
    const form = await req.formData();
    const file = form.get("file");
    const kind = form.get("kind");
    if (!(file instanceof File) || file.size > maxImageBytes || !file.size)
      throw new HttpError(400, "Selecciona una imagen de hasta 5 MB.");
    const bytes = await optimizeImage(
      Buffer.from(await file.arrayBuffer()),
      kind === "logo" || kind === "background" ? kind : "product",
    );
    const name = randomUUID() + ".webp";
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), bytes, { flag: "wx" });
    return NextResponse.json({ url: "/uploads/" + name });
  } catch (e) {
    return fail(e);
  }
}
