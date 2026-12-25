import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { productSchema, quickProductSchema } from "@/lib/validation";
import { adminGuard, fail, HttpError } from "@/lib/http";
type C = { params: Promise<{ id: string }> };
export async function PUT(req: Request, { params }: C) {
  try {
    await adminGuard(req, true);
    const { id } = await params;
    const d = productSchema.parse(await req.json());
    const dupe = await prisma.product.findUnique({ where: { slug: d.slug } });
    if (dupe && dupe.id !== id) throw new HttpError(409, "El slug ya existe.");
    return NextResponse.json(
      await prisma.product.update({
        where: { id },
        data: { ...d, images: JSON.stringify(d.images) },
      }),
    );
  } catch (e) {
    return fail(e);
  }
}
export async function PATCH(req: Request, { params }: C) {
  try {
    await adminGuard(req, true);
    const { id } = await params;
    const d = quickProductSchema.parse(await req.json());
    const p = await prisma.product.findUnique({ where: { id } });
    if (!p) throw new HttpError(404, "Producto no encontrado.");
    return NextResponse.json(
      await prisma.product.update({
        where: { id },
        data: {
          ...d,
          ...(d.price && p.compareAtPrice && d.price >= p.compareAtPrice
            ? { compareAtPrice: null }
            : {}),
        },
      }),
    );
  } catch (e) {
    return fail(e);
  }
}
export async function DELETE(req: Request, { params }: C) {
  try {
    await adminGuard(req, true);
    const { id } = await params;
    const count = await prisma.orderItem.count({ where: { productId: id } });
    if (count)
      throw new HttpError(
        409,
        "El producto tiene historial de ventas. Paúsalo en vez de eliminarlo.",
      );
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
