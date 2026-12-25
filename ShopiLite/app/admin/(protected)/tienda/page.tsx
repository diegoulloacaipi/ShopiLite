import { palettes } from "@/lib/theme";
import { prisma } from "@/lib/prisma";
import StoreSettings from "@/components/store-settings";
export default async function Page() {
  const s = await prisma.storeSettings.findUnique({ where: { id: "main" } });
  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">Personalizar tienda</h1>
        <p className="muted mt-1">
          Configura la marca, el banner y los colores del panel.
        </p>
      </div>
      <StoreSettings
        initial={{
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
