import { readFooter } from "@/lib/footer";
import StoreFooter from "@/components/store-footer";
import { chileanMobile } from "@/lib/mobile";
import Contacto from "@/components/contact";
import { CartProvider } from "@/components/cart";
import { foreground } from "@/lib/theme";
import { storefront } from "@/lib/storefront";
import { prisma } from "@/lib/prisma";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await prisma.storeSettings.findUnique({
    where: { id: "main" },
  });
  const { storePrimary, storeDark, storeAccent } = storefront(settings);
  return (
    <div
      className="store-theme"
      style={
        {
          "--shop-primary": storePrimary,
          "--shop-contrast": foreground(storePrimary),
          "--shop-dark": storeDark,
          "--shop-accent": storeAccent,
        } as React.CSSProperties
      }
    >
      <CartProvider
        showTaxi={!!chileanMobile(settings?.taxiPhone || settings?.phone || "")}
      >
        {children}
        <Contacto settings={settings} />
        <StoreFooter
          name={settings?.name || "ShopiLite"}
          logo={settings?.logo}
          footer={readFooter(settings?.footer, storeDark)}
        />
      </CartProvider>
    </div>
  );
}
