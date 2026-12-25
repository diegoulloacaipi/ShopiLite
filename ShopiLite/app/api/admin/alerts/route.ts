import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { adminGuard, fail } from "@/lib/http";
import { z } from "zod";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    await adminGuard(req);
    const alerts = await prisma.order.findMany({
      where: { paidAt: { not: null }, adminNotified: false },
      select: {
        id: true,
        orderNumber: true,
        totalAmount: true,
        paidAt: true,
        inventoryIssue: true,
      },
      orderBy: { paidAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ alerts });
  } catch (e) {
    return fail(e);
  }
}
export async function POST(req: Request) {
  try {
    await adminGuard(req, true);
    const { ids } = z
      .object({ ids: z.array(z.string()).max(100) })
      .parse(await req.json());
    await prisma.order.updateMany({
      where: { id: { in: ids }, paidAt: { not: null } },
      data: { adminNotified: true },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
