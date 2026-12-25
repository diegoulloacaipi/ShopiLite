import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { clp, dateCL, gatewayLabels } from "@/lib/format";
import {
  CreditCard,
  CalendarDays,
  Truck,
  Package,
  ArrowUpRight,
} from "lucide-react";
import { Status } from "@/components/common";
function key(d: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
export default async function Dashboard() {
  const [paid, waiting, low, latest, products] = await Promise.all([
    prisma.order.findMany({
      where: { paidAt: { not: null } },
      select: { paidAt: true, totalAmount: true },
    }),
    prisma.order.count({ where: { status: { in: ["PAID", "PREPARING"] } } }),
    prisma.product.count({ where: { active: true, stock: { lte: 5 } } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.product.count({ where: { active: true } }),
  ]);
  const today = key(new Date()),
    month = today.slice(0, 7);
  const dayTotal = paid
    .filter((o) => o.paidAt && key(o.paidAt) === today)
    .reduce((s, o) => s + o.totalAmount, 0);
  const monthTotal = paid
    .filter((o) => o.paidAt && key(o.paidAt).slice(0, 7) === month)
    .reduce((s, o) => s + o.totalAmount, 0);
  const cards = [
    { name: "Ventas de hoy", value: clp(dayTotal), icon: CreditCard },
    { name: "Ventas del mes", value: clp(monthTotal), icon: CalendarDays },
    { name: "Por despachar", value: waiting, icon: Truck },
    { name: "Bajo stock (≤ 5)", value: low, icon: Package },
  ];
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="muted mb-1">
            {new Intl.DateTimeFormat("es-CL", {
              dateStyle: "full",
              timeZone: "America/Santiago",
            }).format(new Date())}
          </p>
          <h1 className="page-title">Resumen de tu tienda</h1>
        </div>
        <Link href="/admin/productos" className="btn-primary">
          Gestionar productos <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.name} className="card p-4 sm:p-5">
            <span className="mb-4 inline-flex rounded-xl bg-mint p-2.5 text-pine">
              <c.icon size={20} />
            </span>
            <p className="text-xs font-medium text-slate-500 sm:text-sm">
              {c.name}
            </p>
            <p className="mt-1 break-words text-xl font-bold tracking-tight sm:text-3xl">
              {c.value}
            </p>
          </div>
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between p-5">
          <h2 className="font-bold">Últimas órdenes</h2>
          <Link
            className="text-sm font-semibold text-pine"
            href="/admin/ordenes"
          >
            Ver todas →
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Orden</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Estado</th>
                <th>Total</th>
                <th>Pago</th>
              </tr>
            </thead>
            <tbody>
              {latest.length === 0 ? (
                <tr>
                  <td colSpan={6} className="!py-12 text-center text-slate-500">
                    Todavía no hay órdenes. Realiza una compra de prueba.
                  </td>
                </tr>
              ) : (
                latest.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link
                        className="font-semibold text-pine"
                        href={"/admin/ordenes/" + o.id}
                      >
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td>{dateCL(o.createdAt)}</td>
                    <td>{o.customerName}</td>
                    <td>
                      <Status status={o.status} />
                    </td>
                    <td className="font-semibold">{clp(o.totalAmount)}</td>
                    <td>{gatewayLabels[o.paymentGateway]}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-bold">Catálogo activo</h2>
          <p className="muted mt-1">
            {products} productos visibles en la tienda.
          </p>
        </div>
        <Link href="/" className="btn-secondary">
          Ver tienda <ArrowUpRight size={16} />
        </Link>
      </div>
    </div>
  );
}
