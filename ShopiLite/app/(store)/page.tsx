import { prisma } from "@/lib/prisma";
import StoreHome from "@/components/store-home";
import { imageUrls } from "@/lib/format";
export default async function Home() {
  const [products, settings] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.storeSettings.findUnique({ where: { id: "main" } }),
  ]);
  return (
    <StoreHome
      products={products.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        description: p.description,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        stock: p.stock,
        image: imageUrls(p.images)[0],
      }))}
      hero={{
        title: settings?.heroTitle || "Bienvenido a ShopiLite",
        subtitle: settings?.heroSubtitle || "Descubre nuestro catálogo.",
        image: settings?.heroImage || "",
      }}
    />
  );
}
