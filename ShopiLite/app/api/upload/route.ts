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
    const file = (await req.formData()).get("file");
    if (!(file instanceof File) || file.size > 5 * 1024 * 1024 || !file.size)
      throw new HttpError(400, "Selecciona una imagen de hasta 5 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    let ext = "";
    if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) ext = "jpg";
    else if (
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    )
      ext = "png";
    else if (
      bytes.subarray(0, 4).toString() === "RIFF" &&
      bytes.subarray(8, 12).toString() === "WEBP"
    )
      ext = "webp";
    if (!ext) throw new HttpError(400, "Formato permitido: JPEG, PNG o WebP.");
    const name = randomUUID() + "." + ext;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), bytes, { flag: "wx" });
    return NextResponse.json({ url: "/uploads/" + name });
  } catch (e) {
    return fail(e);
  }
}
