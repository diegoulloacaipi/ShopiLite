import {
  createHash,
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { PaymentGateway, PaymentEnvironment } from "@prisma/client";
export type Credentials = {
  commerceCode?: string;
  apiKey?: string;
  accessToken?: string;
  publicKey?: string;
  webhookSecret?: string;
};
function key() {
  const v = process.env.PAYMENT_ENCRYPTION_KEY || "";
  return v.length >= 32 ? createHash("sha256").update(v).digest() : null;
}
export function encodeCredentials(values: Credentials) {
  const k = key();
  if (!k) {
    if (
      process.env.NODE_ENV === "production" &&
      Object.values(values).some(Boolean)
    )
      throw new Error(
        "Configura PAYMENT_ENCRYPTION_KEY (32 caracteres mínimo)",
      );
    return JSON.stringify(values);
  }
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", k, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(values), "utf8"),
    cipher.final(),
  ]);
  return JSON.stringify({
    encrypted: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
  });
}
export function decodeCredentials(value: string): Credentials {
  const d = JSON.parse(value);
  if (!d.encrypted) return d;
  const k = key();
  if (!k) throw new Error("Falta clave de cifrado de pagos");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    k,
    Buffer.from(d.iv, "base64"),
  );
  cipher.setAuthTag(Buffer.from(d.tag, "base64"));
  return JSON.parse(
    Buffer.concat([
      cipher.update(Buffer.from(d.encrypted, "base64")),
      cipher.final(),
    ]).toString("utf8"),
  );
}
export const manualAllowed = () =>
  process.env.NODE_ENV !== "production" &&
  process.env.ALLOW_MANUAL_TEST === "true";
export async function getConfig(
  gateway: Exclude<PaymentGateway, "MANUAL_TEST">,
) {
  const c = await prisma.paymentConfig.findUnique({ where: { gateway } });
  const stored = decodeCredentials(c?.credentialsJson || "{}");
  const environment: PaymentEnvironment = c?.environment || "INTEGRATION";
  return {
    enabled: c?.enabled ?? false,
    environment,
    credentials: {
      commerceCode: stored.commerceCode || process.env.WEBPAY_COMMERCE_CODE,
      apiKey: stored.apiKey || process.env.WEBPAY_API_KEY,
      accessToken: stored.accessToken || process.env.MP_ACCESS_TOKEN,
      publicKey: stored.publicKey || process.env.MP_PUBLIC_KEY,
      webhookSecret: stored.webhookSecret || process.env.MP_WEBHOOK_SECRET,
    },
  };
}
export async function availablePayments() {
  const [w, m] = await Promise.all([
    getConfig("WEBPAY"),
    getConfig("MERCADOPAGO"),
  ]);
  return [
    {
      id: "WEBPAY" as const,
      enabled:
        w.enabled &&
        (w.environment === "INTEGRATION" ||
          !!(w.credentials.commerceCode && w.credentials.apiKey)),
      test: w.environment === "INTEGRATION",
    },
    {
      id: "MERCADOPAGO" as const,
      enabled:
        m.enabled &&
        !!m.credentials.accessToken &&
        (m.environment === "INTEGRATION" || !!m.credentials.webhookSecret),
      test: m.environment === "INTEGRATION",
    },
    { id: "MANUAL_TEST" as const, enabled: manualAllowed(), test: true },
  ].filter((x) => x.enabled);
}
export function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}
