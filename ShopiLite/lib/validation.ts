import { pointSchema } from "./delivery";
import { chileanMobile } from "./mobile";
import { z } from "zod";
const text = (max: number) =>
  z.string().trim().min(1, "Completa los campos obligatorios").max(max);
const image = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (s) =>
      /^https?:\/\//i.test(s) ||
      /^\/(uploads|products)\/[a-zA-Z0-9._-]+$/.test(s),
    "URL de imagen inválida",
  );
export const productSchema = z
  .object({
    title: text(150),
    category: z
      .string({ required_error: "Indica una categoría." })
      .trim()
      .min(1, "Indica una categoría.")
      .max(80)
      .transform((value) =>
        value.normalize("NFC").replace(/\s+/g, " ").toLocaleLowerCase("es"),
      ),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(180),
    description: z.string().trim().max(10000),
    price: z.number().int().min(1).max(100000000),
    compareAtPrice: z.number().int().min(1).max(100000000).nullable(),
    stock: z.number().int().min(0).max(1000000),
    sku: z.string().trim().max(100).nullable(),
    images: z.array(image).max(12),
    active: z.boolean(),
  })
  .refine((d) => d.compareAtPrice === null || d.compareAtPrice > d.price, {
    message: "El precio anterior debe superar el precio actual.",
  });
export const quickProductSchema = z
  .object({
    price: z.number().int().min(1).max(100000000).optional(),
    stock: z.number().int().min(0).max(1000000).optional(),
    active: z.boolean().optional(),
  })
  .strict();
export const checkoutSchema = z.object({
  deliveryQuoteId: z.string().uuid().optional(),
  destination: pointSchema.optional(),
  sector: z.string().trim().max(60).optional(),
  expectedTotal: z.number().int().positive().optional(),
  customerName: text(150),
  customerEmail: z.string().trim().email().max(254),
  customerPhone: text(30)
    .transform(chileanMobile)
    .pipe(
      z.string().min(1, "Ingresa un celular válido con +56 9 y 8 dígitos."),
    ),
  shippingAddress: text(300),
  shippingCity: text(100),
  shippingNotes: z.string().trim().max(1000).optional(),
  paymentGateway: z.enum(["WEBPAY", "MERCADOPAGO", "MANUAL_TEST"]),
  items: z
    .array(
      z.object({
        productId: text(100),
        quantity: z.number().int().min(1).max(999),
      }),
    )
    .min(1)
    .max(100),
});
export const configSchema = z.object({
  enabled: z.boolean(),
  environment: z.enum(["INTEGRATION", "PRODUCTION"]),
  commerceCode: z.string().trim().max(100).optional(),
  apiKey: z.string().trim().max(1000).optional(),
  accessToken: z.string().trim().max(1000).optional(),
  publicKey: z.string().trim().max(1000).optional(),
  webhookSecret: z.string().trim().max(1000).optional(),
});
