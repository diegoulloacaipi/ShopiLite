import { sameOrigin } from "@/lib/auth";
import { fail, HttpError } from "@/lib/http";
import { addressSchema } from "@/lib/delivery";
import { quoteDelivery } from "@/lib/delivery-server";
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) throw new HttpError(403, "Origen no autorizado.");
    const address = addressSchema.parse(await req.json());
    return Response.json(await quoteDelivery(address), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return fail(e);
  }
}
