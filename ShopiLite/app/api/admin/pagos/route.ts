import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { configSchema } from "@/lib/validation";
import { decodeCredentials, encodeCredentials } from "@/lib/payments/config";
import { adminGuard, fail, HttpError } from "@/lib/http";
import { z } from "zod";
export async function PUT(req: Request) {
  try {
    await adminGuard(req, true);
    const body = await req.json();
    const gateway = z.enum(["WEBPAY", "MERCADOPAGO"]).parse(body.gateway);
    const { environment, enabled, ...credentials } = configSchema.parse(body);
    const prev = await prisma.paymentConfig.findUnique({ where: { gateway } });
    const stored = decodeCredentials(prev?.credentialsJson || "{}");
    const merged = {
      ...stored,
      ...Object.fromEntries(Object.entries(credentials).filter(([, v]) => v)),
    };
    if (
      enabled &&
      gateway === "WEBPAY" &&
      environment === "PRODUCTION" &&
      !(
        (merged.commerceCode || process.env.WEBPAY_COMMERCE_CODE) &&
        (merged.apiKey || process.env.WEBPAY_API_KEY)
      )
    )
      throw new HttpError(400, "Faltan credenciales de Webpay producción.");
    if (
      enabled &&
      gateway === "MERCADOPAGO" &&
      (!(merged.accessToken || process.env.MP_ACCESS_TOKEN) ||
        (environment === "PRODUCTION" &&
          !(merged.webhookSecret || process.env.MP_WEBHOOK_SECRET)))
    )
      throw new HttpError(
        400,
        "Completa el token y, para producción, el secreto del webhook.",
      );
    await prisma.paymentConfig.upsert({
      where: { gateway },
      create: {
        gateway,
        environment,
        enabled,
        credentialsJson: encodeCredentials(merged),
      },
      update: {
        environment,
        enabled,
        credentialsJson: encodeCredentials(merged),
      },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
