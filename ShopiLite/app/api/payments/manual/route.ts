import { NextResponse } from "next/server";
import { z } from "zod";
import { manualAllowed } from "@/lib/payments/config";
import { prisma } from "@/lib/prisma";
import { markPaid } from "@/lib/orders";
import { HttpError, fail } from "@/lib/http";
export async function POST(req: Request) {
  try {
    if (!manualAllowed())
      throw new HttpError(403, "Modo simulado deshabilitado.");
    const { orderId } = z
      .object({ orderId: z.string().min(1) })
      .parse(await req.json());
    const o = await prisma.order.findUnique({ where: { id: orderId } });
    if (!o || o.paymentGateway !== "MANUAL_TEST")
      throw new HttpError(404, "Orden no encontrada.");
    await markPaid(o.id, "MANUAL_TEST", "test:" + o.id, o.totalAmount);
    return NextResponse.json({ url: "/orden/" + o.id });
  } catch (e) {
    return fail(e);
  }
}
