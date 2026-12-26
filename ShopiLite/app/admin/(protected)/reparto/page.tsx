import { classifyStop } from "@/lib/dispatch";
import { prisma } from "@/lib/prisma";
import { readDelivery } from "@/lib/delivery";
import Planner from "@/components/planner";
import { chileDay } from "@/lib/pricing";
export default async function Page() {
  const [settings, orders] = await Promise.all([
    prisma.storeSettings.findUnique({
      where: { id: "main" },
      select: { delivery: true },
    }),
    prisma.order.findMany({
      where: { status: { in: ["PAID", "PREPARING", "SHIPPED"] } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        customerName: true,
        customerPhone: true,
        shippingAddress: true,
        shippingCity: true,
        shippingNotes: true,
        shippingSector: true,
        shippingLat: true,
        shippingLng: true,
        inventoryIssue: true,
        createdAt: true,
      },
    }),
  ]);
  const { lat, lng, sectors } = readDelivery(settings?.delivery);
  const rows = orders.map(({ createdAt, ...o }) => {
    return { ...o, day: chileDay(createdAt), ...classifyStop(o, sectors) };
  });
  return (
    <Planner
      orders={rows}
      origin={lat !== null && lng !== null ? { lat, lng } : null}
      sectors={sectors}
    />
  );
}
