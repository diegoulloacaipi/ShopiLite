import { chileanMobile } from "@/lib/mobile";
import { deliverySchema } from "@/lib/delivery";
import { footerSchema } from "@/lib/footer";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { adminGuard, fail, HttpError } from "@/lib/http";
import { z } from "zod";
const color = z
  .string()
  .regex(/^#[a-f0-9]{6}$/i)
  .optional();
export async function PUT(req: Request) {
  try {
    await adminGuard(req, true);
    const { slides, ...data } = z
      .object({
        slides: z
          .array(
            z.object({
              productId: z.string().min(1),
              headline: z.string().trim().max(80),
            }),
          )
          .max(10)
          .refine(
            (rows) =>
              new Set(rows.map((row) => row.productId)).size === rows.length,
            "Hay productos repetidos.",
          )
          .optional(),
        logo: z
          .string()
          .regex(/^(?:\/uploads\/[\w-]+\.(?:jpg|png|webp))?$/)
          .optional(),
        heroFont: z.enum(["editorial", "modern", "impact", "mono"]).optional(),
        sliderSeconds: z.number().int().min(2).max(60).optional(),
        transitionMs: z.number().int().min(100).max(1500).optional(),
        transitionType: z.enum(["fade", "slide", "zoom", "none"]).optional(),
        address: z.string().trim().max(250).optional(),
        taxiPhone: z
          .string()
          .trim()
          .max(40)
          .refine(
            (value) => !value || !!chileanMobile(value),
            "Revisa el celular de Taxi Mascota. Usa +56 9 y 8 dígitos.",
          )
          .transform(chileanMobile)
          .optional(),
        phone: z
          .string()
          .trim()
          .regex(/^[+0-9 ().-]{0,40}$/, "Revisa el teléfono de contacto.")
          .optional(),
        email: z
          .string()
          .trim()
          .max(254)
          .email("Correo inválido")
          .or(z.literal(""))
          .optional(),
        mapUrl: z
          .string()
          .trim()
          .max(2048)
          .url()
          .regex(/^https:\/\//i, "Usa un enlace HTTPS para el mapa.")
          .or(z.literal(""))
          .optional(),
        storePrimary: color,
        storeDark: color,
        storeAccent: color,
        footer: footerSchema.optional(),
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
    await prisma.$transaction(async (tx) => {
      if (slides) {
        const count = await tx.product.count({
          where: { id: { in: slides.map((row) => row.productId) } },
        });
        if (count !== slides.length)
          throw new HttpError(
            400,
            "Un producto ya no existe. Actualiza la página.",
          );
        await tx.homeSlide.deleteMany();
        if (slides.length)
          await tx.homeSlide.createMany({
            data: slides.map((row, position) => ({ ...row, position })),
          });
      }
      await tx.storeSettings.upsert({
        where: { id: "main" },
        create: { id: "main", ...data },
        update: data,
      });
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}

const configuration = z.union([
  z.object({ delivery: deliverySchema }).strict(),
  z
    .object({
      seoCity: z.string().trim().min(1).max(80),
      seoTitle: z.string().trim().max(100),
      seoDescription: z.string().trim().max(200),
      googleVerification: z
        .string()
        .trim()
        .max(256)
        .regex(
          /^[a-zA-Z0-9_-]*$/,
          "Ingresa solo el código de verificación de Google.",
        ),
    })
    .strict(),
]);
export async function PATCH(req: Request) {
  try {
    await adminGuard(req, true);
    const data = configuration.parse(await req.json());
    await prisma.storeSettings.upsert({
      where: { id: "main" },
      create: {
        id: "main",
        heroTitle: "Bienvenido a nuestra tienda",
        heroSubtitle: "",
        ...data,
      },
      update: data,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
