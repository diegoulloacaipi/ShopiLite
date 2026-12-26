import { nearestFirst, addressSector } from "../lib/route-plan";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addressSchema,
  checkSector,
  deliveryPrice,
  deliverySchema,
  distanceBetween,
  readDelivery,
} from "../lib/delivery";

const point = { lat: -41.47, lng: -72.94 };
const config = { ...readDelivery(null), enabled: true, ...point, maxKm: 15 };

test("Los límites incluyen el extremo superior de cada zona", () => {
  for (const [km, fee] of [
    [0, 0],
    [3, 0],
    [3.001, 2000],
    [7, 2000],
    [7.001, 4000],
    [15, 4000],
  ]) {
    assert.equal(deliveryPrice(config, km)?.shippingFee, fee);
  }
  for (const km of [15.001, -1, NaN])
    assert.equal(deliveryPrice(config, km), null);
  assert.equal(
    deliveryPrice({ ...config, maxKm: null }, 16)?.shippingFee,
    4000,
  );
});

test("Distancia en kilómetros y validación de configuración", () => {
  assert.equal(distanceBetween(point, point), 0);
  assert.ok(
    Math.abs(
      distanceBetween(point, { ...point, lat: point.lat + 1 }) - 111.195,
    ) < 0.001,
  );
  assert.equal(readDelivery(null).enabled, false);
  assert.ok(deliverySchema.safeParse(config).success);
  for (const change of [
    { lat: null },
    { lng: 181 },
    { nearKm: 3 },
    { maxKm: 7 },
    { farFee: 1000 },
  ]) {
    assert.equal(
      deliverySchema.safeParse({ ...config, ...change }).success,
      false,
    );
  }
});

test("El destino es obligatorio y debe tener coordenadas válidas", () => {
  const address = {
    sector: "Otros",
    shippingAddress: "Calle 123",
    shippingCity: "Osorno",
  };
  for (const destination of [
    undefined,
    null,
    { lat: 91, lng: 0 },
    { lat: 0, lng: -181 },
    { lat: "0", lng: 0 },
  ])
    assert.equal(
      addressSchema.safeParse({ ...address, destination }).success,
      false,
    );
  assert.ok(
    addressSchema.safeParse({ ...address, destination: point }).success,
  );
});

test("Sectores, bordes, discrepancias y zonas sin delimitar", () => {
  const a = {
    name: "Centro",
    polygon: [
      { lat: 0, lng: 0 },
      { lat: 1, lng: 0 },
      { lat: 1, lng: 1 },
      { lat: 0, lng: 1 },
    ],
  };
  const sectors = [a, { name: "Mirasol", polygon: [] }];
  for (const p of [
    { lat: 0.5, lng: 0.5 },
    { lat: 1, lng: 0 },
    { lat: 0, lng: 0.5 },
  ]) {
    assert.ok(checkSector(sectors, p, "Centro").verified);
    assert.ok(!checkSector(sectors, p, "Mirasol").valid);
    assert.ok(!checkSector(sectors, p, "Otros").valid);
    assert.ok(
      !checkSector([...sectors, { ...a, name: "Otro" }], p, "Centro").verified,
    );
  }
  assert.ok(!checkSector(sectors, point, "Centro").valid);
  assert.ok(checkSector(sectors, point, "Mirasol").valid);
  assert.ok(!checkSector(sectors, point, "Mirasol").verified);
  assert.ok(!checkSector(sectors, point, "Inexistente").valid);
  assert.ok(!deliverySchema.safeParse({ ...config, sectors: [a, a] }).success);
  assert.ok(
    !deliverySchema.safeParse({
      ...config,
      sectors: [{ ...a, polygon: [point] }],
    }).success,
  );
});
test("Proximidad y clasificación tentativa por dirección", () => {
  const rows = [null, 3, 1, 2].map((lng) => ({
    point: lng === null ? null : { lat: 0, lng },
  }));
  assert.deepEqual(
    nearestFirst(rows, { lat: 0, lng: 0 }).map((o) => o.point?.lng),
    [1, 2, 3, undefined],
  );
  const names = ["Mirasol", "Centro"];
  assert.equal(
    addressSector(names, "Pje. 12, MIRASOL", "Puerto Montt"),
    "Mirasol",
  );
  assert.equal(addressSector(names, "Mirasol, Centro", "Puerto Montt"), null);
  assert.equal(addressSector(names, "Mirasol", "Osorno"), null);
});
