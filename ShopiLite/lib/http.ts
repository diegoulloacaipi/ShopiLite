import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { isAdmin, sameOrigin } from "./auth";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function fail(e: unknown) {
  if (e instanceof HttpError)
    return NextResponse.json({ error: e.message }, { status: e.status });
  if (e instanceof ZodError)
    return NextResponse.json(
      { error: e.issues[0]?.message || "Datos inválidos" },
      { status: 400 },
    );
  console.error(e);
  return NextResponse.json(
    { error: "No se pudo completar la solicitud." },
    { status: 500 },
  );
}
export async function adminGuard(req: Request, write = false) {
  if (!(await isAdmin())) throw new HttpError(401, "Inicia sesión.");
  if (write && !sameOrigin(req))
    throw new HttpError(403, "Origen no autorizado.");
}
