import type { Metadata } from "next";
import "./globals.css";
import { getSettings, siteOrigin } from "@/lib/seo";
import { BrandProvider } from "@/components/brand";
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteOrigin()),
    robots: { index: false, follow: false },
    icons: s?.logo ? { icon: s.logo } : undefined,
    title: (s?.name || "ShopiLite") + " | Tienda online",
  };
}
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const s = await getSettings();
  return (
    <html lang="es-CL">
      <body>
        <BrandProvider
          value={{ name: s?.name || "ShopiLite", logo: s?.logo || "" }}
        >
          {children}
        </BrandProvider>
      </body>
    </html>
  );
}
