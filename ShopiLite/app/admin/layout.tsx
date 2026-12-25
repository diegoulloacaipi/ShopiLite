import { prisma } from "@/lib/prisma";
import { foreground, palettes } from "@/lib/theme";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const s =
    (await prisma.storeSettings.findUnique({ where: { id: "main" } })) ??
    palettes.Bosque;
  return (
    <div
      className="admin-theme"
      style={
        {
          "--primary": s.primaryColor,
          "--button-text": foreground(s.primaryColor),
          "--sidebar": s.sidebarColor,
          "--sidebar-text": foreground(s.sidebarColor),
          "--accent": s.accentColor,
          "--accent-text": foreground(s.accentColor),
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}
