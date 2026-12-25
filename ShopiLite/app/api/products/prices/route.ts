import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { pricing, chileDay } from "@/lib/pricing";
import { fail } from "@/lib/http";
export async function POST(req: Request) {
  try {
    const ids = z
      .array(z.string().max(100))
      .max(100)
      .parse(await req.json());
    const products = await prisma.product.findMany({
      where: { active: true, id: { in: ids } },
    });
    const day = chileDay();
    return Response.json(
      products.map((p) => ({ id: p.id, ...pricing(p, day) })),
    );
  } catch (e) {
    return fail(e);
  }
}
