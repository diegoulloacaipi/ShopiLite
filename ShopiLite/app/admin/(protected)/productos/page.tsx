import { prisma } from "@/lib/prisma";
import ProductsAdmin from "@/components/products-admin";
export default async function Page() {
  const rows = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
  });
  return (
    <ProductsAdmin
      initial={rows.map((p) => ({
        ...p,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      }))}
    />
  );
}
