import { prisma } from "./prisma";
import { chileDay, validDay } from "./pricing";
import { gatewayLabels, statusLabels, dateCL } from "./format";

export type ReportFilters = {
  from?: string;
  to?: string;
  source?: string;
  period?: string;
  all?: string;
  page?: string;
};
export async function salesReport(filters: ReportFilters) {
  const today = chileDay();
  const all = filters.all === "1";
  const from = all ? "" : filters.from || today.slice(0, 8) + "01";
  const to = all ? today : filters.to || today;
  if (!validDay(to) || (!all && (!validDay(from) || from > to))) return null;
  const source: "test" | "both" | "real" =
    filters.source === "test"
      ? "test"
      : filters.source === "both"
        ? "both"
        : "real";
  // Include both edges in UTC and filter the exact calendar dates in Santiago below.
  const range = {
    ...(from ? { gte: new Date(from) } : {}),
    lt: new Date(Date.parse(to) + 2 * 86400000),
  };
  const rows = await prisma.order.findMany({
    where: {
      status: { not: "PENDING" },
      paymentGateway:
        source === "test"
          ? "MANUAL_TEST"
          : source === "real"
            ? { not: "MANUAL_TEST" }
            : undefined,
      OR: [{ paidAt: range }, { paidAt: null, createdAt: range }],
    },
    select: {
      id: true,
      orderNumber: true,
      totalAmount: true,
      shippingFee: true,
      paidAt: true,
      createdAt: true,
      status: true,
      paymentGateway: true,
      items: {
        select: {
          productId: true,
          titleSnapshot: true,
          quantity: true,
          priceSnapshot: true,
          basePriceSnapshot: true,
        },
      },
    },
  });
  const orders = rows
    .map((o) => ({
      ...o,
      date: o.paidAt ?? o.createdAt,
      day: chileDay(o.paidAt ?? o.createdAt),
    }))
    .filter((o) => o.day >= from && o.day <= to)
    .sort((a, b) => +b.date - +a.date);
  const start = from || orders.at(-1)?.day || to;
  const days = Math.round((Date.parse(to) - Date.parse(start)) / 86400000) + 1;
  const monthly = filters.period === "month" || days > 62;
  const timeline = new Map<string, { amount: number; count: number }>();
  const cursor = new Date(start);
  if (monthly) cursor.setUTCDate(1);
  while (+cursor <= Date.parse(to)) {
    timeline.set(cursor.toISOString().slice(0, monthly ? 7 : 10), {
      amount: 0,
      count: 0,
    });
    if (monthly) cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    else cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  const byProduct = new Map<
    string,
    { title: string; units: number; amount: number; discount: number }
  >();
  const byGateway = new Map<string, { amount: number; count: number }>();
  let amount = 0,
    shipping = 0,
    count = 0,
    units = 0,
    discount = 0,
    cancelled = 0,
    cancelledValue = 0;
  const history = orders.map((o) => {
    const included = !!o.paidAt && o.status !== "CANCELLED";
    let saving = 0;
    if (o.status === "CANCELLED") {
      cancelled++;
      cancelledValue += o.totalAmount;
    }
    if (included) {
      amount += o.totalAmount;
      shipping += o.shippingFee;
      count++;
      const bucket = timeline.get(o.day.slice(0, monthly ? 7 : 10))!;
      bucket.amount += o.totalAmount;
      bucket.count++;
      const method = gatewayLabels[o.paymentGateway];
      const totals = byGateway.get(method) ?? { count: 0, amount: 0 };
      totals.amount += o.totalAmount;
      totals.count++;
      byGateway.set(method, totals);
      for (const item of o.items) {
        const product = byProduct.get(item.productId) ?? {
          title: item.titleSnapshot,
          units: 0,
          amount: 0,
          discount: 0,
        };
        const reduction =
          ((item.basePriceSnapshot ?? item.priceSnapshot) -
            item.priceSnapshot) *
          item.quantity;
        saving += reduction;
        discount += reduction;
        units += item.quantity;
        product.units += item.quantity;
        product.amount += item.priceSnapshot * item.quantity;
        product.discount += reduction;
        byProduct.set(item.productId, product);
      }
    }
    return {
      id: o.id,
      number: o.orderNumber,
      date: dateCL(o.date),
      status: o.status,
      method: gatewayLabels[o.paymentGateway],
      total: o.totalAmount,
      shippingFee: o.shippingFee,
      saving,
      included,
    };
  });
  const products = Array.from(byProduct.values()).sort(
    (a, b) => b.units - a.units || b.amount - a.amount,
  );
  const timelineRows = Array.from(timeline, ([period, data]) => ({
    period,
    ...data,
  }));
  const payments = Array.from(byGateway, ([method, data]) => ({
    method,
    ...data,
  }));
  const average = count ? Math.round(amount / count) : 0;
  return {
    start,
    to,
    source,
    all,
    monthly,
    days,
    history,
    products,
    timelineRows,
    payments,
    amount,
    count,
    units,
    discount,
    cancelled,
    cancelledValue,
    average,
    shipping,
  };
}
export type Report = NonNullable<Awaited<ReturnType<typeof salesReport>>>;
export function reportTables(r: Report) {
  return {
    resumen: [
      [
        "Desde",
        "Hasta",
        "Origen",
        "Ventas CLP",
        "Órdenes pagadas vigentes",
        "Ticket promedio CLP",
        "Unidades",
        "Descuentos CLP",
        "Canceladas",
        "Valor cancelado CLP",
        "Despachos incluidos CLP",
      ],
      [
        r.start,
        r.to,
        r.source,
        r.amount,
        r.count,
        r.average,
        r.units,
        r.discount,
        r.cancelled,
        r.cancelledValue,
        r.shipping,
      ],
    ],
    ventas: [
      ["Periodo", "Órdenes", "Ventas CLP"],
      ...r.timelineRows.map((t) => [t.period, t.count, t.amount]),
    ],
    pagos: [
      ["Medio de pago", "Órdenes", "Ventas CLP"],
      ...r.payments.map((t) => [t.method, t.count, t.amount]),
    ],
    productos: [
      ["Producto", "Unidades", "Ventas CLP", "Descuentos CLP"],
      ...r.products.map((p) => [p.title, p.units, p.amount, p.discount]),
    ],
    ordenes: [
      [
        "Orden",
        "Fecha de pago o creación",
        "Estado",
        "Medio de pago",
        "Importe CLP",
        "Descuento contabilizado CLP",
        "Venta contabilizada CLP",
        "Despacho CLP",
      ],
      ...r.history.map((o) => [
        o.number,
        o.date,
        statusLabels[o.status],
        o.method,
        o.total,
        o.saving,
        o.included ? o.total : 0,
        o.shippingFee,
      ]),
    ],
  };
}
