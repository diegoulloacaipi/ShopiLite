import type { Order } from "@prisma/client";
import { checkSector, type Sector } from "./delivery";
import { addressSector } from "./route-plan";

export function classifyStop(
  o: Pick<
    Order,
    | "shippingLat"
    | "shippingLng"
    | "shippingAddress"
    | "shippingCity"
    | "shippingSector"
  >,
  sectors: Sector[],
) {
  const point =
    o.shippingLat !== null && o.shippingLng !== null
      ? { lat: o.shippingLat, lng: o.shippingLng }
      : null;
  const matches = point ? checkSector(sectors, point).matches : [];
  const detected = matches.length === 1 ? matches[0].name : null;
  return {
    point,
    group:
      detected ||
      o.shippingSector ||
      addressSector(
        sectors.map((s) => s.name),
        o.shippingAddress,
        o.shippingCity,
      ) ||
      "Sin clasificar",
    review: !detected || !!(o.shippingSector && o.shippingSector !== detected),
  };
}
