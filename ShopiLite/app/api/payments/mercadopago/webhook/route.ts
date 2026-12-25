import { NextResponse } from "next/server";
import { WebhookSignatureValidator } from "mercadopago";
import { mercadoPago } from "@/lib/payments/mercadopago";
import { getConfig } from "@/lib/payments/config";
import { markPaid } from "@/lib/orders";
import { fail, HttpError } from "@/lib/http";
export async function POST(req: Request) {
  try {
    const query = new URL(req.url).searchParams;
    const b = await req.json();
    const type = query.get("type") || b.type;
    if (type !== "payment") return NextResponse.json({ received: true });
    const { environment, credentials } = await getConfig("MERCADOPAGO");
    const id = query.get("data.id") || String(b.data?.id || "");
    if (!/^\d+$/.test(id)) throw new HttpError(400, "ID inválido.");
    if (credentials.webhookSecret) {
      try {
        WebhookSignatureValidator.validate({
          xSignature: req.headers.get("x-signature"),
          xRequestId: req.headers.get("x-request-id"),
          dataId: query.get("data.id"),
          secret: credentials.webhookSecret,
          toleranceSeconds: 300,
        });
      } catch {
        throw new HttpError(401, "Firma inválida.");
      }
    } else if (environment === "PRODUCTION")
      throw new HttpError(503, "Falta secreto de webhook.");
    const result = await mercadoPago.confirmTransaction(id);
    if (result)
      await markPaid(
        result.orderId,
        "MERCADOPAGO",
        result.transactionId,
        result.amount,
      );
    return NextResponse.json({ received: true });
  } catch (e) {
    return fail(e);
  }
}
