import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { HttpError } from "./http";
import { prisma } from "./prisma";
import {
  checkSector,
  readDelivery,
  deliveryPrice,
  distanceBetween,
  type Address,
  type Delivery,
} from "./delivery";

let windowStart = 0,
  requests = 0;
function limitRequests() {
  if (Date.now() - windowStart >= 60000) {
    windowStart = Date.now();
    requests = 0;
  }
  if (++requests > 60)
    throw new HttpError(429, "Muchas consultas de reparto. Espera un minuto.");
}
function fingerprint(address: Address, config: Delivery) {
  return createHash("sha256")
    .update(
      JSON.stringify([
        address.shippingAddress,
        address.shippingCity,
        address.sector,
        address.destination.lat,
        address.destination.lng,
        config,
      ]),
    )
    .digest("hex");
}
export async function quoteDelivery(address: Address) {
  limitRequests();
  const settings = await prisma.storeSettings.findUnique({
    where: { id: "main" },
    select: { delivery: true },
  });
  const config = readDelivery(settings?.delivery);
  if (!config.enabled || config.lat === null || config.lng === null)
    throw new HttpError(409, "La configuración cambió. Recarga la página.");
  const { destination } = address;
  if (!checkSector(config.sectors, destination, address.sector).valid)
    throw new HttpError(
      422,
      "El punto no coincide con el sector. Revisa ambos antes de continuar.",
    );
  const distanceKm = distanceBetween(
    { lat: config.lat, lng: config.lng },
    destination,
  );
  const price = deliveryPrice(config, distanceKm);
  if (!price)
    throw new HttpError(
      422,
      "La dirección está fuera de nuestra cobertura de reparto. Contacta a la tienda.",
    );
  const expiresAt = new Date(Date.now() + 15 * 60000);
  await prisma.deliveryQuote.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  });
  const quote = await prisma.deliveryQuote.create({
    data: { distanceKm, expiresAt, fingerprint: fingerprint(address, config) },
  });
  return {
    ...price,
    id: quote.id,
    expiresAt,
    distanceKm: Number(distanceKm.toFixed(2)),
  };
}
export async function redeemDelivery(
  tx: Prisma.TransactionClient,
  input: Omit<Address, "destination" | "sector"> & {
    sector?: string;
    destination?: Address["destination"];
  } & { deliveryQuoteId?: string; expectedTotal?: number },
) {
  const settings = await tx.storeSettings.findUnique({
    where: { id: "main" },
    select: { delivery: true },
  });
  const config = readDelivery(settings?.delivery);
  if (!config.enabled) return { shippingFee: 0, shippingZone: null };
  const invalid = new HttpError(
    409,
    "Vuelve a calcular el despacho. La cotización falta, venció o cambió.",
  );
  const { destination, sector } = input;
  if (
    !sector ||
    !destination ||
    !input.deliveryQuoteId ||
    input.expectedTotal === undefined
  )
    throw invalid;
  const quote = await tx.deliveryQuote.findUnique({
    where: { id: input.deliveryQuoteId },
  });
  if (
    !quote ||
    quote.expiresAt <= new Date() ||
    quote.fingerprint !== fingerprint({ ...input, destination, sector }, config)
  )
    throw invalid;
  const price = deliveryPrice(config, quote.distanceKm);
  if (!price) throw invalid;
  const used = await tx.deliveryQuote.deleteMany({ where: { id: quote.id } });
  if (!used.count) throw invalid;
  return {
    ...price,
    shippingSector: sector,
    sectorVerified: checkSector(config.sectors, destination, sector).verified,
    shippingLat: destination.lat,
    shippingLng: destination.lng,
  };
}
