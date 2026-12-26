import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readDelivery } from "@/lib/delivery";
import { classifyStop } from "@/lib/dispatch";
import { chileDay, validDay } from "@/lib/pricing";
import { nearestFirst } from "@/lib/route-plan";
import Driver from "@/components/driver";

export const metadata = { title: "Modo reparto" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ sector?: string; day?: string; demo?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const demo = params.demo === "1";
  const day =
    typeof params.day === "string" && validDay(params.day) ? params.day : "";
  const sector = typeof params.sector === "string" ? params.sector : "";
  const [settings, orders] = await Promise.all([
    prisma.storeSettings.findUnique({
      where: { id: "main" },
      select: { delivery: true },
    }),
    prisma.order.findMany({
      where: {
        status: "SHIPPED",
        inventoryIssue: false,
        ...(demo
          ? { paymentGateway: "MANUAL_TEST" as const }
          : {
              paymentGateway: { not: "MANUAL_TEST" as const },
              paidAt: { not: null },
            }),
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        orderNumber: true,
        shippingAddress: true,
        shippingCity: true,
        shippingSector: true,
        shippingLat: true,
        shippingLng: true,
        shippingNotes: true,
        customerName: true,
        customerPhone: true,
        createdAt: true,
        items: { select: { quantity: true, titleSnapshot: true } },
      },
    }),
  ]);
  const { sectors, lat, lng } = readDelivery(settings?.delivery);
  const origin = lat !== null && lng !== null ? { lat, lng } : null;
  const rows = orders
    .filter((o) => !day || chileDay(o.createdAt) === day)
    .map(({ createdAt, ...o }) => ({ ...o, ...classifyStop(o, sectors) }));
  const names = Array.from(new Set(rows.map((o) => o.group))).sort((a, b) =>
    a.localeCompare(b, "es"),
  );
  const stops = names
    .filter((name) => !sector || name === sector)
    .flatMap((name) =>
      nearestFirst(
        rows.filter((o) => o.group === name),
        origin,
      ),
    );
  return (
    <Driver
      key={JSON.stringify([day, sector, demo])}
      stops={stops}
      demo={demo}
      sector={sector}
      day={day}
      names={names}
    />
  );
}
