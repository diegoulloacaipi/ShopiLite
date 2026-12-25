import { getSettings, getProduct, productSeo } from "@/lib/seo";
import StructuredData from "@/components/structured-data";
import { pricing, chileDay } from "@/lib/pricing";
import ProductGrid from "@/components/product-grid";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { imageUrls } from "@/lib/format";
import ProductDetail from "@/components/product-detail";
type Props = { params: Promise<{ slug: string }> };
async function productData({ params }: Props) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getProduct(slug),
    getSettings(),
  ]);
  if (!product?.active) notFound();
  const day = chileDay();
  return { p: product, day, ...productSeo(product, settings, day) };
}
export async function generateMetadata(props: Props) {
  return (await productData(props)).meta;
}
export default async function Page(props: Props) {
  const { p, day, schema } = await productData(props);
  const otherActive = { active: true, id: { not: p.id } };
  const related = p.category
    ? await prisma.product.findMany({
        where: { ...otherActive, category: p.category },
        orderBy: { createdAt: "desc" },
        take: 4,
      })
    : [];
  const suggestions = related.length
    ? related
    : await prisma.product.findMany({
        where: { ...otherActive, slide: { isNot: null } },
        orderBy: { slide: { position: "asc" } },
        take: 4,
      });

  return (
    <>
      {" "}
      <StructuredData data={schema} />
      <ProductDetail
        key={p.id}
        product={{
          id: p.id,
          title: p.title,
          slug: p.slug,
          description: p.description,
          ...pricing(p, day),
          stock: p.stock,
          sku: p.sku,
          images: imageUrls(p.images),
          image: imageUrls(p.images)[0],
        }}
      >
        {suggestions.length > 0 && (
          <section className="mt-12 border-t pt-8">
            <h2 className="text-3xl font-bold tracking-tight">
              {related.length
                ? "Productos relacionados"
                : "Productos destacados"}
            </h2>
            <ProductGrid
              list={suggestions.map(
                ({ id, title, slug, stock, images, ...prices }) => ({
                  id,
                  title,
                  slug,
                  ...pricing(prices, day),
                  stock,
                  image: imageUrls(images)[0],
                }),
              )}
            />
          </section>
        )}
      </ProductDetail>
    </>
  );
}
