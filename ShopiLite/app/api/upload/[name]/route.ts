import { readFile } from "node:fs/promises";
import path from "node:path";

// Next puede haber indexado public antes de que se subiera la imagen.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  const match = /^[a-f0-9-]{36}\.(jpg|png|webp)$/.exec(name);
  if (!match) return new Response(null, { status: 404 });
  try {
    const bytes = await readFile(
      path.join(process.cwd(), "public", "uploads", name),
    );
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/" + (match[1] === "jpg" ? "jpeg" : match[1]),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
