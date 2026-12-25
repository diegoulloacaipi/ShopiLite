import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { clp, dateCL, gatewayLabels } from "@/lib/format";
import { ArrowUpRight } from "lucide-react";
import DashboardCards from "@/components/dashboard-cards";
import { Status } from "@/components/common";

const localDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Santiago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const limit = 5;
const orderFields = {
  id: true,
  orderNumber: true,
  customerName: true,
  totalAmount: true,
  status: true,
  paymentGateway: true,
  createdAt: true,
  paidAt: true,
} as const;

export default async function Dashboard() {
  const now = new Date();
  const today = localDate.format(now);
  const month = today.slice(0, 7);
  // Santiago midnight falls after UTC midnight. Filter the boundary hours locally.
  const [paid, preparing, shipped, low, latest, products] = await Promise.all([
    prisma.order.findMany({
      where: {
        status: "PAID",
        paidAt: { gte: new Date(month + "-01T00:00:00Z"), lte: now },
      },
      select: orderFields,
      orderBy: { paidAt: "desc" },
    }),
    prisma.order.findMany({
      where: { status: "PREPARING" },
      select: orderFields,
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.findMany({
      where: { status: "SHIPPED" },
      select: orderFields,
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      where: { active: true, stock: { lte: limit } },
      select: { id: true, title: true, sku: true, stock: true },
      orderBy: [{ stock: "asc" }, { title: "asc" }],
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      where: { status: { not: "PENDING" } },
      take: 8,
      select: orderFields,
    }),
    prisma.product.count({ where: { active: true } }),
  ]);
  const monthOrders = paid.filter(
    (o) => o.paidAt && localDate.format(o.paidAt).startsWith(month),
  );
  const todayOrders = monthOrders.filter(
    (o) => o.paidAt && localDate.format(o.paidAt) === today,
  );
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="muted mb-1">
            {new Intl.DateTimeFormat("es-CL", {
              dateStyle: "full",
              timeZone: "America/Santiago",
            }).format(now)}
          </p>
          <h1 className="page-title">Resumen de tu tienda</h1>
        </div>
        <Link href="/admin/productos" className="btn-primary">
          Gestionar productos <ArrowUpRight size={17} />
        </Link>
      </div>
      <DashboardCards
        today={todayOrders}
        month={monthOrders}
        preparing={preparing}
        shipped={shipped}
        low={low}
        limit={limit}
      />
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
          <table className="data-table mobile-rows">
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
                    <td data-label="Orden">
                      <Link
                        className="font-semibold text-pine"
                        href={"/admin/ordenes/" + o.id}
                      >
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td data-label="Fecha">{dateCL(o.createdAt)}</td>
                    <td data-label="Cliente">{o.customerName}</td>
                    <td data-label="Estado">
                      <Status status={o.status} />
                    </td>
                    <td data-label="Total" className="font-semibold">
                      {clp(o.totalAmount)}
                    </td>
                    <td data-label="Pago">{gatewayLabels[o.paymentGateway]}</td>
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
