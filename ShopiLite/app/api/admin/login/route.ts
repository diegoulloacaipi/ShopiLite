import { NextResponse } from "next/server";
import { login, sameOrigin } from "@/lib/auth";
import { fail, HttpError } from "@/lib/http";
import { z } from "zod";
// Limitación global por proceso para el inicio de sesión local.
let attempts = 0,
  windowStart = Date.now();
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) throw new HttpError(403, "Origen inválido.");
    if (Date.now() - windowStart > 60000) {
      windowStart = Date.now();
      attempts = 0;
    }
    if (++attempts > 12)
      throw new HttpError(429, "Demasiados intentos. Espera un minuto.");
    const { password } = z
      .object({ password: z.string().max(500) })
      .parse(await req.json());
    if (!(await login(password)))
      throw new HttpError(401, "Contraseña incorrecta.");
    attempts = 0;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
