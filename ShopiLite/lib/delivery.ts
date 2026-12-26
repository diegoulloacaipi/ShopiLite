import { z } from "zod";

export const pointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const otherSector = "Otros";
const initialSectors = () =>
  [
    "Centro",
    "Costanera Oriente",
    "Mirasol",
    "Valle Volcanes",
    "La Paloma",
    "Alerce",
    "Cardonal",
    "Chinquihue",
    "Pichi Pelluco",
    "Bosquemar",
    "Puerta Sur",
  ].map((name) => ({ name, polygon: [] as Point[] }));
const sectorsSchema = z
  .array(
    z.object({
      name: z.string().trim().min(1).max(60),
      polygon: z
        .array(pointSchema)
        .max(150)
        .refine(
          (points) =>
            !points.length ||
            (points.length >= 3 &&
              Math.abs(
                points.reduce((area, a, i) => {
                  const b = points[(i + 1) % points.length];
                  return area + a.lng * b.lat - b.lng * a.lat;
                }, 0),
              ) > 1e-12),
          "Dibuja un área con al menos tres puntos o borra el contorno.",
        ),
    }),
  )
  .max(60)
  .refine(
    (list) =>
      new Set(
        [...list.map((s) => s.name), otherSector].map((n) => n.toLowerCase()),
      ).size ===
      list.length + 1,
    "Usa nombres únicos. Otros está reservado.",
  );
export type Sector = z.infer<typeof sectorsSchema>[number];

export function containsPoint(vertices: Point[], p: Point) {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const a = vertices[i],
      b = vertices[j];
    const cross =
      (p.lng - a.lng) * (b.lat - a.lat) - (p.lat - a.lat) * (b.lng - a.lng);
    if (
      Math.abs(cross) < 1e-12 &&
      (p.lat - a.lat) * (p.lat - b.lat) <= 0 &&
      (p.lng - a.lng) * (p.lng - b.lng) <= 0
    )
      return true;
    if (
      a.lat > p.lat !== b.lat > p.lat &&
      p.lng < a.lng + ((p.lat - a.lat) * (b.lng - a.lng)) / (b.lat - a.lat)
    )
      inside = !inside;
  }
  return inside;
}
export function checkSector(sectors: Sector[], point: Point, name?: string) {
  const matches = sectors.filter((s) => containsPoint(s.polygon, point));
  const chosen = sectors.find((s) => s.name === name);
  const valid = matches.length
    ? matches.some((s) => s.name === name)
    : name === otherSector || chosen?.polygon.length === 0;
  return { matches, valid, verified: valid && matches.length === 1 };
}
const km = z.number().finite().min(0).max(2000);
const cost = z.number().int().positive().max(10000000);
export const deliverySchema = z
  .object({
    enabled: z.boolean(),
    sectors: sectorsSchema.default(initialSectors),
    lat: z.number().min(-90).max(90).nullable(),
    lng: z.number().min(-180).max(180).nullable(),
    freeKm: km,
    nearKm: km,
    maxKm: km.nullable(),
    nearFee: cost,
    farFee: cost,
  })
  .refine(
    (d) => !d.enabled || (d.lat !== null && d.lng !== null),
    "Indica la latitud y la longitud del punto de despacho.",
  )
  .refine(
    (d) => d.nearKm > d.freeKm && (d.maxKm === null || d.maxKm > d.nearKm),
    "Los radios deben aumentar en cada tramo.",
  )
  .refine(
    (d) => d.farFee > d.nearFee,
    "La tarifa lejana debe superar la intermedia.",
  );
export type Delivery = z.infer<typeof deliverySchema>;
export function readDelivery(value: unknown): Delivery {
  if (value == null)
    return {
      enabled: false,
      sectors: initialSectors(),
      lat: null,
      lng: null,
      freeKm: 3,
      nearKm: 7,
      maxKm: null,
      nearFee: 2000,
      farFee: 4000,
    };
  return deliverySchema.parse(value);
}
export const addressSchema = z.object({
  destination: pointSchema,
  sector: z.string().trim().min(1).max(60),
  shippingAddress: z
    .string()
    .trim()
    .min(3, "Ingresa la calle y el número.")
    .max(300),
  shippingCity: z.string().trim().min(2, "Ingresa la ciudad.").max(100),
});
export type Address = z.infer<typeof addressSchema>;
export type Point = { lat: number; lng: number };
export function distanceBetween(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function deliveryPrice(d: Delivery, distance: number) {
  if (
    !Number.isFinite(distance) ||
    distance < 0 ||
    (d.maxKm !== null && distance > d.maxKm)
  )
    return null;
  if (distance <= d.freeKm)
    return { shippingFee: 0, shippingZone: "Radio gratuito" };
  if (distance <= d.nearKm)
    return { shippingFee: d.nearFee, shippingZone: "Zona intermedia" };
  return { shippingFee: d.farFee, shippingZone: "Zona lejana" };
}
