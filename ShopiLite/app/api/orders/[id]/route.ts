import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { adminGuard, fail, HttpError } from "@/lib/http";
type C = { params: Promise<{ id: string }> };
export async function PATCH(req: Request, { params }: C) {
  try {
    await adminGuard(req, true);
    const { id } = await params;
    const { status } = z
      .object({ status: z.enum(["PREPARING", "SHIPPED", "CANCELLED"]) })
      .parse(await req.json());
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) throw new HttpError(404, "Orden no encontrada.");
    const allowed =
      status === "CANCELLED"
        ? order.status === "PENDING" && !order.paymentReference
        : status === "PREPARING"
          ? order.status === "PAID"
          : order.status === "PAID" || order.status === "PREPARING";
    if (!allowed || order.inventoryIssue)
      throw new HttpError(
        409,
        "Cambio de estado no válido o incidencia de stock.",
      );
    const r = await prisma.order.updateMany({
      where: { id, status: order.status },
      data: { status },
    });
    if (!r.count) throw new HttpError(409, "Estado cambiado; recarga.");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
