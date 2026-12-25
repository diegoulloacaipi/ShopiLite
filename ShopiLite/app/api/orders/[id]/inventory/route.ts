import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { adminGuard, fail, HttpError } from "@/lib/http";
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await adminGuard(req, true);
    const { id } = await params;
    await prisma.$transaction(async (tx) => {
      const o = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!o || o.status !== "PAID" || !o.inventoryIssue)
        throw new HttpError(
          409,
          "No existe una incidencia de inventario por resolver.",
        );
      const claim = await tx.order.updateMany({
        where: { id, inventoryIssue: true, status: "PAID" },
        data: { inventoryIssue: false },
      });
      if (!claim.count) throw new HttpError(409, "La incidencia ya cambió.");
      for (const i of o.items) {
        const res = await tx.product.updateMany({
          where: { id: i.productId, stock: { gte: i.quantity } },
          data: { stock: { decrement: i.quantity } },
        });
        if (!res.count)
          throw new HttpError(
            409,
            "Stock todavía insuficiente: " + i.titleSnapshot,
          );
      }
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
