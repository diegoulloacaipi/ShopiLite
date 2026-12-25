import { NextResponse } from "next/server";
import { z } from "zod";
import { initPayment } from "@/lib/payments/init";
import { fail } from "@/lib/http";
export async function POST(req: Request) {
  try {
    const { orderId } = z
      .object({ orderId: z.string().min(1).max(100) })
      .parse(await req.json());
    return NextResponse.json(await initPayment(orderId, "MERCADOPAGO"));
  } catch (e) {
    return fail(e);
  }
}
