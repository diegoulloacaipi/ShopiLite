import { canIndex, siteOrigin } from "@/lib/seo";
import { readFooter } from "@/lib/footer";
import { storefront } from "@/lib/storefront";
import { palettes } from "@/lib/theme";
import { prisma } from "@/lib/prisma";
import StoreSettings from "@/components/store-settings";
export default async function Page() {
  const [s, slides, products] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: "main" } }),
    prisma.homeSlide.findMany({
      orderBy: { position: "asc" },
      select: { productId: true, headline: true },
    }),
    prisma.product.findMany({
      orderBy: { title: "asc" },
      select: {
        id: true,
        title: true,
        active: true,
        price: true,
        compareAtPrice: true,
      },
    }),
  ]);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">Personalizar tienda</h1>
        <p className="muted mt-1">
          Configura la marca, el slider, la bienvenida, el contacto, el pie de
          página y los colores del panel.
        </p>
      </div>
      <StoreSettings
        indexable={canIndex()}
        site={siteOrigin()}
        products={products}
        initial={{
          ...storefront(s),
          footer: readFooter(s?.footer, s?.storeDark),
          seoCity: s?.seoCity || "Puerto Montt",
          seoTitle: s?.seoTitle || "",
          seoDescription: s?.seoDescription || "",
          googleVerification: s?.googleVerification || "",
          slides,
          logo: s?.logo || "",
          primaryColor: s?.primaryColor ?? palettes.Bosque.primaryColor,
          sidebarColor: s?.sidebarColor ?? palettes.Bosque.sidebarColor,
          accentColor: s?.accentColor ?? palettes.Bosque.accentColor,
          name: s?.name || "ShopiLite",
          heroTitle: s?.heroTitle || "Bienvenido a nuestra tienda",
          heroSubtitle: s?.heroSubtitle || "",
          heroImage: s?.heroImage || "",
        }}
      />
    </div>
  );
}
