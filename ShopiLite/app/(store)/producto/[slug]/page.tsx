import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { imageUrls } from "@/lib/format";
import ProductDetail from "@/components/product-detail";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = await prisma.product.findUnique({ where: { slug } });
  if (!p?.active) notFound();
  return (
    <ProductDetail
      product={{
        id: p.id,
        title: p.title,
        slug: p.slug,
        description: p.description,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        stock: p.stock,
        sku: p.sku,
        images: imageUrls(p.images),
        image: imageUrls(p.images)[0],
      }}
    />
  );
}
