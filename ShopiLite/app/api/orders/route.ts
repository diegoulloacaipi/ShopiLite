import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkoutSchema } from "@/lib/validation";
import { createOrder } from "@/lib/orders";
import { adminGuard, fail } from "@/lib/http";
export async function GET(req: Request) {
  try {
    await adminGuard(req);
    return NextResponse.json(
      await prisma.order.findMany({
        where: { status: { not: "PENDING" } },
        orderBy: { createdAt: "desc" },
        include: { items: true },
        take: 200,
      }),
    );
  } catch (e) {
    return fail(e);
  }
}
export async function POST(req: Request) {
  try {
    const order = await createOrder(checkoutSchema.parse(await req.json()));
    return NextResponse.json(
      {
        id: order.id,
        orderNumber: order.orderNumber,
        totalAmount: order.totalAmount,
        shippingFee: order.shippingFee,
      },
      { status: 201 },
    );
  } catch (e) {
    return fail(e);
  }
}
