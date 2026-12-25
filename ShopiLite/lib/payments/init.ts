import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http";
import { availablePayments } from "./config";
import { webpay } from "./webpay";
import { mercadoPago } from "./mercadopago";
import type { PaymentProvider } from "./types";
export async function initPayment(
  id: string,
  gateway: "WEBPAY" | "MERCADOPAGO",
) {
  if (!(await availablePayments()).some((p) => p.id === gateway))
    throw new HttpError(400, "Pasarela no disponible.");
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order || order.paymentGateway !== gateway || order.status !== "PENDING")
    throw new HttpError(404, "Orden pendiente no encontrada.");
  const claim = "initializing:" + id;
  const result = await prisma.order.updateMany({
    where: { id, paymentReference: null, status: "PENDING" },
    data: { paymentReference: claim },
  });
  if (!result.count)
    throw new HttpError(409, "Ya existe un intento de pago para esta orden.");
  try {
    const provider: PaymentProvider =
      gateway === "WEBPAY" ? webpay : mercadoPago;
    const start = await provider.createTransaction(order);
    await prisma.order.update({
      where: { id },
      data: { paymentReference: start.reference },
    });
    return { url: start.url, token: start.token };
  } catch (e) {
    await prisma.order.updateMany({
      where: { id, paymentReference: claim },
      data: { paymentReference: null },
    });
    throw e;
  }
}
