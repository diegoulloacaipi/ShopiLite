import { createHmac, timingSafeEqual, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
const COOKIE = "shopilite_admin";
const maxAge = 60 * 60 * 8;
function secret() {
  const s = process.env.SESSION_SECRET;
  if (
    !s ||
    s.length < 32 ||
    (process.env.NODE_ENV === "production" && s.startsWith("solo-desarrollo"))
  )
    throw new Error("Configura SESSION_SECRET seguro");
  return s;
}
export function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
const sign = (v: string) =>
  createHmac("sha256", secret()).update(v).digest("hex");
export async function isAdmin() {
  try {
    const token = (await cookies()).get(COOKIE)?.value;
    if (!token) return false;
    const [time, nonce, sig] = token.split(".");
    return !!(
      time &&
      nonce &&
      sig &&
      Number(time) > Date.now() &&
      equal(sig, sign(time + "." + nonce))
    );
  } catch {
    return false;
  }
}
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
export async function login(password: string) {
  if (
    !process.env.ADMIN_PASSWORD ||
    !equal(password, process.env.ADMIN_PASSWORD)
  )
    return false;
  const payload =
    String(Date.now() + maxAge * 1000) + "." + randomBytes(16).toString("hex");
  (await cookies()).set(COOKIE, payload + "." + sign(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  return true;
}
export async function logout() {
  (await cookies()).delete(COOKIE);
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");

  const expected = new URL(
    process.env.APP_URL || "http://localhost:3000"
  ).origin;

  // Validación normal
  if (origin === expected) {
    return true;
  }

  // Compatibilidad con GitHub Codespaces
  if (
    process.env.NODE_ENV === "development" &&
    process.env.CODESPACES === "true" &&
    origin === "https://localhost:3000" &&
    req.headers.get("sec-fetch-site") === "same-origin"
  ) {
    return true;
  }

  return false;
}