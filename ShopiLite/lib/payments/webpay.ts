import {
  WebpayPlus,
  IntegrationApiKeys,
  IntegrationCommerceCodes,
} from "transbank-sdk";
import { appUrl, getConfig } from "./config";
import type { PaymentProvider, PaymentOrder } from "./types";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http";
async function client() {
  const c = await getConfig("WEBPAY");
  const { commerceCode, apiKey } = c.credentials;
  if (c.environment === "PRODUCTION") {
    if (!commerceCode || !apiKey)
      throw new HttpError(503, "Webpay no configurado.");
    return WebpayPlus.Transaction.buildForProduction(commerceCode, apiKey);
  }
  return WebpayPlus.Transaction.buildForIntegration(
    commerceCode && apiKey
      ? commerceCode
      : IntegrationCommerceCodes.WEBPAY_PLUS,
    commerceCode && apiKey ? apiKey : IntegrationApiKeys.WEBPAY,
  );
}
export const webpay: PaymentProvider = {
  async createTransaction(order: PaymentOrder) {
    const tx = await client();
    const r = await tx.create(
      order.orderNumber,
      order.id,
      order.totalAmount,
      appUrl() + "/api/payments/webpay/commit",
    );
    if (typeof r.token !== "string" || typeof r.url !== "string")
      throw new Error("Respuesta Webpay inválida");
    return { url: r.url, token: r.token, reference: r.token };
  },
  async confirmTransaction(token) {
    const order = await prisma.order.findUnique({
      where: { paymentReference: token },
    });
    if (!order || order.paymentGateway !== "WEBPAY")
      throw new HttpError(404, "Transacción desconocida.");
    if (order.paidAt)
      return {
        orderId: order.id,
        amount: order.totalAmount,
        transactionId: order.paymentTransactionId!,
      };
    const tx = await client();
    let r;
    try {
      r = await tx.commit(token);
    } catch {
      r = await tx.status(token);
    }
    if (r.status !== "AUTHORIZED" || r.response_code !== 0) return null;
    if (
      r.buy_order !== order.orderNumber ||
      r.session_id !== order.id ||
      Number(r.amount) !== order.totalAmount
    )
      throw new HttpError(409, "Respuesta Webpay no coincide.");
    return {
      orderId: order.id,
      amount: Number(r.amount),
      transactionId: "webpay:" + token,
    };
  },
};
