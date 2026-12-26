import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { optimizeImage } from "../lib/optimize-image";
const sample = () =>
  sharp({
    create: {
      width: 2400,
      height: 1200,
      channels: 4,
      background: { r: 24, g: 130, b: 190, alpha: 0.5 },
    },
  });
test("WebP para productos, logos y fondos con proporción y transparencia", async () => {
  const png = await sample().png().toBuffer();
  for (const [kind, width] of [
    ["product", 1600],
    ["logo", 768],
    ["background", 1920],
  ] as const) {
    const result = await optimizeImage(png, kind);
    const meta = await sharp(result).metadata();
    assert.equal(meta.format, "webp");
    assert.equal(meta.width, width);
    assert.equal(meta.height, width / 2);
    assert.ok(meta.hasAlpha);
    assert.deepEqual(await optimizeImage(result, kind), result);
  }
});
test("JPEG respeta orientación y elimina EXIF sin ampliar", async () => {
  const jpg = await sample()
    .resize(200)
    .jpeg()
    .withMetadata({ orientation: 6 })
    .toBuffer();
  const meta = await sharp(await optimizeImage(jpg, "product")).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.width, 100);
  assert.equal(meta.height, 200);
  assert.equal(meta.exif, undefined);
});
test("Rechaza archivos dañados o de otros formatos", async () => {
  for (const bytes of [
    Buffer.from("RIFF0000WEBP"),
    await sample().gif().toBuffer(),
  ])
    await assert.rejects(optimizeImage(bytes, "product"), { status: 400 });
});
