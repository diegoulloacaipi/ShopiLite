import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { absolute } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await prisma.product.findMany({
    where: { active: true },
    orderBy: { slug: "asc" },
    select: { slug: true, updatedAt: true },
  });
  return [
    { url: absolute("/") },
    ...products.map((p) => ({
      url: absolute("/producto/" + encodeURIComponent(p.slug)),
      lastModified: p.updatedAt,
    })),
  ];
}
