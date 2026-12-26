import { MercadoPagoConfig, Preference, Payment } from "mercadopago";
import { appUrl, getConfig } from "./config";
import type { PaymentProvider } from "./types";
import { HttpError } from "@/lib/http";
async function client() {
  const config = await getConfig("MERCADOPAGO");
  if (!config.credentials.accessToken)
    throw new HttpError(503, "Mercado Pago no configurado.");
  return {
    sdk: new MercadoPagoConfig({
      accessToken: config.credentials.accessToken,
      options: { timeout: 12000 },
    }),
    config,
  };
}
export const mercadoPago: PaymentProvider = {
  async createTransaction(order) {
    const { sdk, config } = await client();
    const url = appUrl() + "/orden/" + order.id;
    const response = await new Preference(sdk).create({
      body: {
        items: [
          ...order.items.map((i) => ({
            id: i.productId,
            title: i.titleSnapshot,
            quantity: i.quantity,
            unit_price: i.priceSnapshot,
            currency_id: "CLP",
          })),
          ...(order.shippingFee > 0
            ? [
                {
                  id: "delivery",
                  title: "Despacho",
                  quantity: 1,
                  unit_price: order.shippingFee,
                  currency_id: "CLP",
                },
              ]
            : []),
        ],
        payer: { email: order.customerEmail },
        external_reference: order.id,
        back_urls: { success: url, pending: url, failure: url },
        notification_url: appUrl() + "/api/payments/mercadopago/webhook",
        ...(appUrl().startsWith("https://") ? { auto_return: "approved" } : {}),
      },
      requestOptions: { idempotencyKey: order.id },
    });
    const redirect =
      config.environment === "INTEGRATION"
        ? response.sandbox_init_point || response.init_point
        : response.init_point;
    if (!response.id || !redirect) throw new Error("Respuesta MP inválida");
    return { reference: response.id, url: redirect };
  },
  async confirmTransaction(id) {
    const { sdk, config } = await client();
    const payment = await new Payment(sdk).get({ id });
    if (payment.status !== "approved") return null;
    if (
      !payment.external_reference ||
      payment.currency_id !== "CLP" ||
      typeof payment.transaction_amount !== "number" ||
      String(payment.id) !== id ||
      payment.live_mode !== (config.environment === "PRODUCTION")
    )
      throw new HttpError(409, "Pago Mercado Pago no coincide.");
    return {
      orderId: payment.external_reference,
      amount: payment.transaction_amount,
      transactionId: "mp:" + id,
    };
  },
};
