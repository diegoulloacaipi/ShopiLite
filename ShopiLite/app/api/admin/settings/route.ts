import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { adminGuard, fail } from "@/lib/http";
import { z } from "zod";
const color = z
  .string()
  .regex(/^#[a-f0-9]{6}$/i)
  .optional();
export async function PUT(req: Request) {
  try {
    await adminGuard(req, true);
    const data = z
      .object({
        logo: z
          .string()
          .regex(/^(?:\/uploads\/[\w-]+\.(?:jpg|png|webp))?$/)
          .optional(),
        primaryColor: color,
        sidebarColor: color,
        accentColor: color,
        name: z.string().trim().min(1).max(80),
        heroTitle: z.string().trim().min(1).max(150),
        heroSubtitle: z.string().trim().max(300),
        heroImage: z
          .string()
          .trim()
          .max(2048)
          .refine(
            (s) =>
              !s || /^https?:\/\//i.test(s) || /^\/uploads\/[\w.-]+$/.test(s),
          ),
      })
      .parse(await req.json());
    await prisma.storeSettings.upsert({
      where: { id: "main" },
      create: { id: "main", ...data },
      update: data,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
