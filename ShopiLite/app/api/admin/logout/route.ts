import { NextResponse } from "next/server";
import { logout } from "@/lib/auth";
import { adminGuard, fail } from "@/lib/http";
export async function POST(req: Request) {
  try {
    await adminGuard(req, true);
    await logout();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
