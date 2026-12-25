import { catalogCategory } from "../lib/categories";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const products = [
  [
    "Cama Nube para perros",
    "cama-nube",
    "Cojín ovalado de 65 × 50 cm con borde acolchado y funda lavable.",
    29990,
    14,
  ],
  [
    "Rascador de sisal",
    "rascador-sisal",
    "Poste de 55 cm con base tapizada y pelota colgante para gatos.",
    21990,
    8,
  ],
  [
    "Plato de cerámica Salvia",
    "plato-salvia",
    "Cuenco esmaltado de 450 ml para agua o alimento. Apto para lavavajillas.",
    8990,
    26,
  ],
  [
    "Pelota de caucho coral",
    "pelota-coral",
    "Pelota con relieve de 7 cm para juegos de buscar y traer bajo supervisión.",
    4990,
    34,
  ],
  [
    "Collar ajustable Azul",
    "collar-azul",
    "Collar de tejido suave para perros con cuello de 30 a 45 cm. Incluye argolla metálica.",
    9990,
    16,
  ],
  [
    "Ratón de fieltro",
    "raton-fieltro",
    "Juguete de 9 cm para gatos con orejas de fieltro y cola de cordón.",
    3990,
    21,
  ],
  [
    "Transportadora Arena",
    "transportadora-arena",
    "Bolso ventilado de 42 × 28 × 27 cm con asas reforzadas y base extraíble.",
    34990,
    5,
  ],
  [
    "Cepillo de bambú",
    "cepillo-bambu",
    "Cepillo ovalado de 20 cm con cerdas flexibles para el cuidado diario del pelaje.",
    11990,
    12,
  ],
] as const;
async function main() {
  await prisma.$transaction(async (tx) => {
    const catalog = [];
    for (const [title, slug, description, price, stock] of products) {
      catalog.push(
        await tx.product.upsert({
          where: { slug },
          create: {
            title,
            slug,
            category: catalogCategory(slug),
            description,
            price,
            stock,
            sku: "PET-" + slug,
            images: JSON.stringify(["/products/" + slug + ".svg"]),
          },
          update: {},
        }),
      );
    }
    const statuses = [
      "PAID",
      "PREPARING",
      "SHIPPED",
      "CANCELLED",
      "SHIPPED",
      "PREPARING",
      "PAID",
      "SHIPPED",
    ] as const;
    for (const [i, status] of statuses.entries()) {
      const orderNumber = "DEMO-" + (1001 + i);
      if (await tx.order.findUnique({ where: { orderNumber } })) continue;
      const createdAt = new Date(Date.now() - (i * i * 8 + 1) * 3600000);
      const paidAt =
        status === "CANCELLED" ? null : new Date(+createdAt + 300000);
      const items = [catalog[i], catalog[(i + 3) % catalog.length]].map(
        (product, j) => ({
          productId: product.id,
          titleSnapshot: product.title,
          priceSnapshot: product.price,
          quantity: j === 1 && i % 2 === 0 ? 2 : 1,
        }),
      );
      if (paidAt)
        for (const item of items) {
          const result = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (!result.count)
            throw new Error("Stock insuficiente para " + orderNumber);
        }
      await tx.order.create({
        data: {
          orderNumber,
          status,
          createdAt,
          paidAt,
          paymentGateway: "MANUAL_TEST",
          adminNotified: true,
          customerName:
            ["Ana", "Luis", "Eva", "Diego", "Sofía", "Carla", "Mario", "Julia"][
              i
            ] + " Demo",
          customerEmail: "demo" + i + "@example.com",
          customerPhone: "+56000000000",
          shippingAddress: "Calle de Ejemplo " + (100 + i),
          shippingCommune: ["Ñuñoa", "Providencia", "Santiago"][i % 3],
          shippingCity: "Santiago",
          shippingNotes: "Simulación. No despachar.",
          totalAmount: items.reduce(
            (sum, item) => sum + item.priceSnapshot * item.quantity,
            0,
          ),
          items: { create: items },
        },
      });
    }
  });
  for (const gateway of ["WEBPAY", "MERCADOPAGO"] as const)
    await prisma.paymentConfig.upsert({
      where: { gateway },
      create: {
        gateway,
        enabled: gateway === "WEBPAY",
        environment: "INTEGRATION",
      },
      update: {},
    });
  await prisma.counter.upsert({
    where: { id: "orders" },
    create: { id: "orders", value: 1000 },
    update: {},
  });
  await prisma.storeSettings.upsert({
    where: { id: "main" },
    create: {
      id: "main",
      heroTitle: "Todo para perros y gatos",
      heroSubtitle:
        "Descubre juguetes, camas y accesorios para acompañar a tu mascota cada día.",
      heroImage: "",
    },
    update: {},
  });
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
