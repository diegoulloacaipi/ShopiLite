import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { adminGuard, fail, HttpError } from "@/lib/http";
import { chileDay, discountedPrice, validDay } from "@/lib/pricing";
const date = z.string().refine(validDay, "Fecha no válida.");
const discount = z
  .object({
    discountPercent: z.number().int().min(1).max(99),
    discountStart: date,
    discountEnd: date,
  })
  .refine(
    (s) => s.discountStart <= s.discountEnd && s.discountEnd >= chileDay(),
    "Revisa las fechas. El descuento no puede terminar antes de comenzar ni en el pasado.",
  );
export async function PUT(req: Request) {
  try {
    await adminGuard(req, true);
    const { ids, schedule } = z
      .object({
        ids: z.array(z.string().min(1)).min(1).max(500),
        schedule: discount.nullable(),
      })
      .parse(await req.json());
    const where = { id: { in: ids } };
    await prisma.$transaction(async (tx) => {
      const rows = await tx.product.findMany({
        where,
        select: { price: true, title: true },
      });
      if (rows.length !== ids.length)
        throw new HttpError(409, "Revisa la selección de productos.");
      if (schedule) {
        const invalid = rows.find(
          (p) => discountedPrice(p.price, schedule.discountPercent) >= p.price,
        );
        if (invalid)
          throw new HttpError(
            400,
            "El descuento debe rebajar al menos un peso en " + invalid.title,
          );
      }
      await tx.product.updateMany({
        where,
        data: schedule ?? {
          discountStart: null,
          discountEnd: null,
          discountPercent: null,
        },
      });
    });
    return Response.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
