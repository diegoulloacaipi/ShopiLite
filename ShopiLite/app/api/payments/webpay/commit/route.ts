import { NextResponse } from "next/server";
import { webpay } from "@/lib/payments/webpay";
import { markPaid } from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import { appUrl } from "@/lib/payments/config";
import { fail } from "@/lib/http";
async function handle(req: Request) {
  try {
    const data =
      req.method === "POST"
        ? await req.formData()
        : new URL(req.url).searchParams;
    const token = data.get("token_ws");
    if (typeof token !== "string" || !token) {
      const abort = data.get("TBK_TOKEN");
      const o =
        typeof abort === "string"
          ? await prisma.order.findUnique({
              where: { paymentReference: abort },
            })
          : null;
      return NextResponse.redirect(
        appUrl() +
          (o ? "/orden/" + o.id + "?interrumpido=1" : "/?payment=cancelled"),
        303,
      );
    }
    const order = await prisma.order.findUnique({
      where: { paymentReference: token },
    });
    const result = await webpay.confirmTransaction(token);
    if (result)
      await markPaid(
        result.orderId,
        "WEBPAY",
        result.transactionId,
        result.amount,
      );
    return NextResponse.redirect(
      appUrl() + (order ? "/orden/" + order.id : "/?payment=cancelled"),
      303,
    );
  } catch (e) {
    return fail(e);
  }
}
export const GET = handle;
export const POST = handle;
