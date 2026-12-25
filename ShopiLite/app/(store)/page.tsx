import { getSettings, homeSeo } from "@/lib/seo";
import StructuredData from "@/components/structured-data";
import Watermark from "@/components/watermark";
import { pricing, chileDay } from "@/lib/pricing";
import Image from "next/image";
import PetTaxi from "@/components/pet-taxi";
import { storefront, fonts } from "@/lib/storefront";
import { prisma } from "@/lib/prisma";
import StoreHome from "@/components/store-home";
import { imageUrls } from "@/lib/format";
export async function generateMetadata() {
  return homeSeo(await getSettings()).meta;
}
export default async function Home() {
  const [products, settings, sales] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      include: { slide: true },
      orderBy: { createdAt: "asc" },
    }),
    getSettings(),
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: {
        order: {
          paidAt: { not: null },
          status: { in: ["PAID", "PREPARING", "SHIPPED", "DELIVERED"] },
        },
      },
      _sum: { quantity: true },
    }),
  ]);
  const units = new Map(sales.map((s) => [s.productId, s._sum.quantity ?? 0]));
  products.sort((a, b) => (units.get(b.id) ?? 0) - (units.get(a.id) ?? 0));
  const { heroFont, sliderSeconds, transitionMs, transitionType } =
    storefront(settings);
  const custom = settings?.heroImage;
  const day = chileDay();
  return (
    <main>
      <StructuredData data={homeSeo(settings).schema} />
      <section
        className={`store-welcome relative isolate overflow-hidden text-white ${custom ? "grid min-h-[55svh] place-items-center text-center" : "!bg-none !bg-[var(--shop-dark)] md:grid md:min-h-[clamp(420px,40vw,760px)] md:items-center"}`}
      >
        {custom ? (
          <>
            <img
              alt=""
              fetchPriority="high"
              src={custom}
              className="absolute inset-0 -z-20 h-full w-full object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-black/45" />
          </>
        ) : (
          <div className="relative -z-10 aspect-[1.55] md:absolute md:inset-0 md:aspect-auto">
            <Image
              priority
              fill
              sizes="100vw"
              src="/bienvenida-mascotas.png"
              alt=""
              className="object-cover object-[95%_center] md:object-[64%_center]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--shop-dark)] via-transparent via-25% md:via-50% md:bg-gradient-to-r md:from-black/65 md:via-black/20 md:to-transparent" />
          </div>
        )}
        <div
          className={
            custom
              ? "mx-auto max-w-5xl px-6 pb-24 pt-16"
              : "mx-auto w-full max-w-7xl px-5 pb-24 pt-4 md:py-14 lg:px-10"
          }
        >
          <div className={`min-w-0 break-words ${custom ? "" : "md:w-[46%]"}`}>
            <h1
              style={{
                fontFamily: fonts[heroFont as keyof typeof fonts]?.family,
              }}
              className={`font-black tracking-tight drop-shadow-md ${custom ? "text-5xl leading-tight sm:text-7xl lg:text-8xl" : "text-balance text-[clamp(2.5rem,5.1vw,4.5rem)] leading-[1.04]"}`}
            >
              {settings?.heroTitle || "Bienvenido a ShopiLite"}
            </h1>
            <p
              className={`mt-5 text-lg drop-shadow-md sm:text-xl ${custom ? "mx-auto max-w-2xl" : "max-w-md"}`}
            >
              {settings?.heroSubtitle ?? "Descubre nuestro catálogo."}
            </p>
            <a
              className="mt-8 inline-block rounded-full bg-white px-6 py-3 font-bold text-pine hover:bg-emerald-50"
              href={
                products.some((p) => p.slide) ? "#destacados" : "#productos"
              }
            >
              Explorar tienda ↓
            </a>
          </div>
        </div>
        <Watermark logo={settings?.logo} />
      </section>
      <StoreHome
        animation={{ sliderSeconds, transitionMs, transitionType }}
        products={products.map((p) => ({
          id: p.id,
          slide: p.slide,
          title: p.title,
          category: p.category.trim() || "otros",
          slug: p.slug,
          description: p.description,
          ...pricing(p, day),
          stock: p.stock,
          image: imageUrls(p.images)[0],
        }))}
      />
      <PetTaxi
        logo={settings?.logo}
        phone={settings?.taxiPhone || settings?.phone || ""}
      />
    </main>
  );
}
