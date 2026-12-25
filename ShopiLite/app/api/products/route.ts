import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/validation";
import { adminGuard, fail, HttpError } from "@/lib/http";
import { isAdmin } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return NextResponse.json(
      await prisma.product.findMany({
        where: (await isAdmin()) ? {} : { active: true },
        orderBy: { createdAt: "desc" },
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
