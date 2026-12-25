import { PrismaClient } from "@prisma/client";
import { catalogCategory } from "../lib/categories";

const db = new PrismaClient();
async function main() {
  const products = await db.product.findMany({
    where: { category: "" },
    select: { id: true, slug: true },
  });
  await db.$transaction(
    products.map(({ id, slug }) =>
      db.product.updateMany({
        where: { id, category: "" },
        data: { category: catalogCategory(slug) },
      }),
    ),
  );
  console.log("Productos sin categoría procesados", products.length);
}
main().finally(() => db.$disconnect());
