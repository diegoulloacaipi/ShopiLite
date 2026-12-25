import type { Metadata } from "next";
import "./globals.css";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { BrandProvider } from "@/components/brand";
export const dynamic = "force-dynamic";
const settings = cache(() =>
  prisma.storeSettings.findUnique({ where: { id: "main" } }),
);
export async function generateMetadata(): Promise<Metadata> {
  const s = await settings();
  return {
    icons: s?.logo ? { icon: s.logo } : undefined,
    title: (s?.name || "ShopiLite") + " | Tienda online",
    description: "Comercio electrónico simple y moderno.",
  };
}
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const s = await settings();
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
