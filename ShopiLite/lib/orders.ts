import { redeemDelivery } from "./delivery-server";
import { pricing, chileDay } from "@/lib/pricing";
import { prisma } from "./prisma";
import { HttpError } from "./http";
import { checkoutSchema } from "./validation";
import { availablePayments } from "./payments/config";
import { orderAlert } from "./notifications/orderAlert";
import type { PaymentGateway } from "@prisma/client";
import type { z } from "zod";
export async function createOrder(input: z.infer<typeof checkoutSchema>) {
  if (!(await availablePayments()).some((p) => p.id === input.paymentGateway))
    throw new HttpError(400, "Método de pago no disponible.");
  const quantities = new Map<string, number>();
  for (const item of input.items)
    quantities.set(
      item.productId,
      (quantities.get(item.productId) || 0) + item.quantity,
    );
  return prisma.$transaction(async (tx) => {
    const delivery = await redeemDelivery(tx, input);
    const products = await tx.product.findMany({
      where: { id: { in: [...quantities.keys()] }, active: true },
    });
    if (products.length !== quantities.size)
      throw new HttpError(409, "Un producto ya no está disponible.");
    const day = chileDay();
    const items = products.map((p) => {
      const quantity = quantities.get(p.id)!;
      if (quantity > p.stock || quantity > 999)
        throw new HttpError(409, "Stock insuficiente: " + p.title);
      return {
        productId: p.id,
        titleSnapshot: p.title,
        basePriceSnapshot: p.price,
        priceSnapshot: pricing(p, day).price,
        quantity,
      };
    });
    const totalAmount = items.reduce(
      (sum, i) => sum + i.priceSnapshot * i.quantity,
      delivery.shippingFee,
    );
    if (totalAmount > 2147483647)
      throw new HttpError(400, "Monto excede el límite.");
    if (
      input.expectedTotal !== undefined &&
      input.expectedTotal !== totalAmount
    )
      throw new HttpError(
        409,
        "El precio cambió. Revisa el nuevo total antes de pagar.",
      );
    const counter = await tx.counter.upsert({
      where: { id: "orders" },
      create: { id: "orders", value: 1001 },
      update: { value: { increment: 1 } },
    });
    const {
      items: _,
      expectedTotal,
      deliveryQuoteId,
      destination,
      sector,
      ...data
    } = input;
    return tx.order.create({
      data: {
        ...data,
        ...delivery,
        orderNumber: "ORD-" + counter.value,
        totalAmount,
        items: { create: items },
      },
      include: { items: true },
    });
  });
}
export async function markPaid(
  orderId: string,
  gateway: PaymentGateway,
  transactionId: string,
  amount: number,
) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (
      !order ||
      order.paymentGateway !== gateway ||
      order.totalAmount !== amount
    )
      throw new HttpError(409, "Pago no coincide con la orden.");
    if (order.paidAt) {
      if (order.paymentTransactionId !== transactionId)
        throw new HttpError(409, "La orden ya tiene otro pago.");
      return { order, changed: false };
    }
    if (order.status !== "PENDING")
      throw new HttpError(409, "Orden no disponible para confirmar.");
    const stock = await tx.product.findMany({
      where: { id: { in: order.items.map((i) => i.productId) } },
    });
    const inventoryIssue = order.items.some(
      (i) => (stock.find((p) => p.id === i.productId)?.stock ?? 0) < i.quantity,
    );
    // Compare-and-set: una confirmación repetida no descuenta inventario.
    const claim = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING", paidAt: null },
      data: {
        status: "PAID",
        paidAt: new Date(),
        paymentTransactionId: transactionId,
        inventoryIssue,
      },
    });
    if (claim.count !== 1)
      throw new HttpError(409, "Confirmación concurrente; reintenta.");
    if (!inventoryIssue)
      for (const item of order.items) {
        const updated = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1)
          throw new HttpError(
            409,
            "Stock cambió durante la confirmación. Reintenta.",
          );
      }
    return {
      order: await tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: { items: true },
      }),
      changed: true,
    };
  });
  if (result.changed) await orderAlert(result.order);
  return result.order;
}
