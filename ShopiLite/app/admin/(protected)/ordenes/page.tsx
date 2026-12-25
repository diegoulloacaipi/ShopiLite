import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { clp, dateCL, gatewayLabels, statusLabels } from "@/lib/format";
import { Status } from "@/components/common";
import type { OrderStatus } from "@prisma/client";
const filters = [
  "ALL",
  "PENDING",
  "PAID",
  "PREPARING",
  "SHIPPED",
  "CANCELLED",
] as const;
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const filter = filters.find((s) => s === status) || "ALL";
  const orders = await prisma.order.findMany({
    where: filter === "ALL" ? {} : { status: filter as OrderStatus },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">Órdenes</h1>
        <p className="muted mt-1">
          Revisa pagos, prepara pedidos y gestiona despachos.
        </p>
      </div>
      <div className="card overflow-hidden">
        <div className="flex flex-wrap gap-2 p-4">
          {filters.map((s) => (
            <Link
              className={s === filter ? "btn-primary" : "btn-secondary"}
              key={s}
              href={"/admin/ordenes" + (s === "ALL" ? "" : "?status=" + s)}
            >
              {s === "ALL" ? "Todas" : statusLabels[s]}
            </Link>
          ))}
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Orden</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Estado</th>
                <th>Ciudad</th>
                <th>Total</th>
                <th>Pago</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link
                      className="font-bold text-pine"
                      href={"/admin/ordenes/" + o.id}
                    >
                      {o.orderNumber}
                    </Link>
                    {o.inventoryIssue && (
                      <p className="text-xs text-red-700">
                        Incidencia de stock
                      </p>
                    )}
                  </td>
                  <td>{dateCL(o.createdAt)}</td>
                  <td>{o.customerName}</td>
                  <td>
                    <Status status={o.status} />
                  </td>
                  <td>{o.shippingCity}</td>
                  <td className="font-bold">{clp(o.totalAmount)}</td>
                  <td>{gatewayLabels[o.paymentGateway]}</td>
                </tr>
              ))}
              {!orders.length && (
                <tr>
                  <td colSpan={7} className="!py-12 text-center text-slate-500">
                    No hay órdenes en este estado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
