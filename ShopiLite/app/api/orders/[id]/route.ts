import { availableStatuses, nextStatuses } from "@/lib/order-status";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { adminGuard, fail, HttpError } from "@/lib/http";
type C = { params: Promise<{ id: string }> };
export async function PATCH(req: Request, { params }: C) {
  try {
    await adminGuard(req, true);
    const { id } = await params;
    const { status, cancellationReason, previousStatus } = z
      .object({
        status: z.enum(nextStatuses),
        previousStatus: z.enum(["PAID", "PREPARING", "SHIPPED"]).optional(),
        cancellationReason: z.string().trim().max(1000).optional(),
      })
      .parse(await req.json());
    const cancelling = status === "CANCELLED";
    if (cancelling && !cancellationReason)
      throw new HttpError(400, "Escribe el motivo de la cancelación.");
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!order) throw new HttpError(404, "Orden no encontrada.");
      if (
        !order.paidAt ||
        (previousStatus && previousStatus !== order.status) ||
        !availableStatuses(order.status, order.inventoryIssue).includes(status)
      )
        throw new HttpError(
          409,
          "Cambio no permitido. Revisa el pago, el stock y el estado actual.",
        );
      const result = await tx.order.updateMany({
        where: {
          id,
          status: order.status,
          inventoryIssue: order.inventoryIssue,
        },
        data: cancelling
          ? {
              status,
              cancellationReason,
              inventoryIssue: false,
              adminNotified: true,
            }
          : { status },
      });
      if (!result.count)
        throw new HttpError(409, "La orden cambió. Recarga la página.");
      if (cancelling && !order.inventoryIssue && order.status !== "SHIPPED") {
        for (const item of order.items)
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
      }
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
