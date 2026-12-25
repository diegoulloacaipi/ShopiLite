import { chileDay, pricing } from "@/lib/pricing";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/validation";
import { adminGuard, fail, HttpError } from "@/lib/http";
import { isAdmin } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const admin = await isAdmin();
    const products = await prisma.product.findMany({
      where: admin ? {} : { active: true },
      orderBy: { createdAt: "desc" },
    });
    const day = chileDay();
    return NextResponse.json(
      admin
        ? products
        : products.map((p) => {
            const {
              discountPercent,
              discountStart,
              discountEnd,
              ...publicData
            } = p;
            return { ...publicData, ...pricing(p, day) };
          }),
    );
  } catch (e) {
    return fail(e);
  }
}
export async function POST(req: Request) {
  try {
    await adminGuard(req, true);
    const d = productSchema.parse(await req.json());
    if (await prisma.product.findUnique({ where: { slug: d.slug } }))
      throw new HttpError(409, "El slug ya existe.");
    return NextResponse.json(
      await prisma.product.create({
        data: { ...d, images: JSON.stringify(d.images) },
      }),
      { status: 201 },
    );
  } catch (e) {
    return fail(e);
  }
}
