import { test } from "node:test";
import assert from "node:assert/strict";
import { chileDay, pricing, validDay } from "../lib/pricing";

const item = {
  price: 12345,
  compareAtPrice: 15000,
  discountPercent: 15,
  discountStart: "2026-12-23",
  discountEnd: "2026-12-25",
};
test("Fechas inclusivas y redondeo en pesos, sin sumar el precio de referencia", () => {
  const regular = { price: 12345, compareAtPrice: 15000, offer: null };
  assert.deepEqual(pricing(item, "2026-12-22"), regular);
  for (const day of ["2026-12-23", "2026-12-24", "2026-12-25"]) {
    assert.deepEqual(pricing(item, day), {
      price: 10493,
      compareAtPrice: 12345,
      offer: { percent: 15, end: "2026-12-25" },
    });
  }
  assert.deepEqual(pricing(item, "2026-12-26"), regular);
});
test("Cambio de fecha local en Santiago en verano e invierno", () => {
  assert.equal(chileDay(new Date("2026-12-26T02:59:59Z")), "2026-12-25");
  assert.equal(chileDay(new Date("2026-12-26T03:00:00Z")), "2026-12-26");
  assert.equal(chileDay(new Date("2026-07-26T03:59:59Z")), "2026-07-25");
  assert.equal(chileDay(new Date("2026-07-26T04:00:00Z")), "2026-07-26");
});
test("Validación de fechas y precios mínimos", () => {
  assert.equal(validDay("2026-02-29"), false);
  assert.equal(validDay("2028-02-29"), true);
  assert.equal(validDay("2026-13-01"), false);
  assert.equal(pricing({ ...item, price: 1 }, "2026-12-24").offer, null);
  assert.equal(
    pricing({ ...item, price: 10, discountPercent: 99 }, "2026-12-24").price,
    1,
  );
});
