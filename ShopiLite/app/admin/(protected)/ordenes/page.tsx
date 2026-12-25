import DeliveryLinks from "@/components/delivery-links";
import OrderState from "@/components/order-state";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { clp, dateCL, gatewayLabels, statusLabels } from "@/lib/format";
import { Status } from "@/components/common";
import type { Prisma } from "@prisma/client";
const filters = [
  "ALL",
  "PAID",
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const filter = filters.find((s) => s === params.status) || "ALL";
  const page = Math.max(
    1,
    Math.min(100000, parseInt(params.page || "1", 10) || 1),
  );
  const where: Prisma.OrderWhereInput = {
    status: filter === "ALL" ? { not: "PENDING" } : filter,
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q } },
            { customerName: { contains: q } },
            { shippingAddress: { contains: q } },
            { shippingCity: { contains: q } },
            { customerPhone: { contains: q } },
          ],
        }
      : {}),
  };
  const size = 25;
  const rows = await prisma.order.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * size,
    take: size + 1,
  });
  const orders = rows.slice(0, size);
  function url(status: string, pageNumber = 1) {
    const query = new URLSearchParams();
    if (status !== "ALL") query.set("status", status);
    if (q) query.set("q", q);
    if (pageNumber > 1) query.set("page", String(pageNumber));
    return "/admin/ordenes" + (query.size ? "?" + query : "");
  }
  const detail = (id: string) =>
    "/admin/ordenes/" +
    id +
    "?" +
    new URLSearchParams({ status: filter, q, page: String(page) });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">Órdenes</h1>
        <Link
          href="/admin/ordenes?status=SHIPPED"
          className="btn-primary min-h-11"
        >
          En reparto
        </Link>
      </div>
      <form className="flex gap-2" action="/admin/ordenes" key={q}>
        <input type="hidden" name="status" value={filter} />
        <input
          type="search"
          className="field flex-1"
          name="q"
          maxLength={100}
          aria-label="Buscar por orden, cliente, teléfono o dirección"
          placeholder="Orden, cliente o dirección"
          defaultValue={q}
        />
        <button className="btn-secondary">Buscar</button>
      </form>
      {q && (
        <Link
          href={"/admin/ordenes?status=" + filter}
          className="inline-flex min-h-11 items-center text-sm font-bold text-pine"
        >
          Limpiar búsqueda ×
        </Link>
      )}
      <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
        {filters.map((s) => (
          <Link
            aria-current={s === filter ? "page" : undefined}
            className={
              "min-h-11 max-sm:!px-1 max-sm:!text-xs " +
              (s === filter ? "btn-primary" : "btn-secondary")
            }
            key={s}
            href={url(s)}
          >
            {s === "ALL" ? "Todas" : statusLabels[s]}
          </Link>
        ))}
      </div>
      <div className="space-y-4 xl:hidden">
        {orders.map((o) => (
          <article
            key={o.id}
            className="card space-y-3 p-4 shadow-sm [overflow-wrap:anywhere]"
          >
            <Link href={detail(o.id)} className="block space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-pine">
                  {o.orderNumber} →
                </span>
                <Status status={o.status} />
              </div>
              <h2 className="text-lg font-bold">{o.customerName}</h2>
              <p className="font-medium">{o.shippingAddress}</p>
              <p className="text-sm text-slate-600">{o.shippingCity}</p>
            </Link>
            {o.inventoryIssue && <p className="error">Incidencia de stock</p>}
            {o.shippingNotes && (
              <p className="rounded-lg bg-sand p-3 text-sm">
                <b>Notas de entrega</b>
                <br />
                {o.shippingNotes}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-1 text-sm">
              <span className="muted">
                {dateCL(o.createdAt)} · {gatewayLabels[o.paymentGateway]}
              </span>
              <strong>{clp(o.totalAmount)}</strong>
            </div>
            {o.status !== "CANCELLED" && o.status !== "DELIVERED" && (
              <DeliveryLinks order={o} />
            )}
            <div className="flex flex-wrap gap-2 border-t pt-3">
              <Link className="btn-secondary min-h-11 grow" href={detail(o.id)}>
                Ver detalle
              </Link>
              {o.paidAt && (
                <OrderState
                  id={o.id}
                  number={o.orderNumber}
                  status={o.status}
                  issue={o.inventoryIssue}
                />
              )}
            </div>
          </article>
        ))}
        {!orders.length && (
          <p className="card p-6 text-center">
            No hay órdenes para estos filtros.
          </p>
        )}
      </div>
      <div className="card hidden overflow-hidden xl:block">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Orden</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Estado</th>
                <th>Acciones</th>
                <th>Ciudad</th>
                <th>Total</th>
                <th>Pago</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link className="font-bold text-pine" href={detail(o.id)}>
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
                  <td>
                    {o.paidAt && (
                      <OrderState
                        id={o.id}
                        number={o.orderNumber}
                        status={o.status}
                        issue={o.inventoryIssue}
                      />
                    )}
                  </td>
                  <td>{o.shippingCity}</td>
                  <td className="font-bold">{clp(o.totalAmount)}</td>
                  <td>{gatewayLabels[o.paymentGateway]}</td>
                </tr>
              ))}
              {!orders.length && (
                <tr>
                  <td colSpan={8} className="!py-12 text-center text-slate-500">
                    No hay órdenes en este estado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {(page > 1 || rows.length > size) && (
        <nav className="flex flex-wrap items-center justify-between gap-2">
          {page > 1 && (
            <Link className="btn-secondary" href={url(filter, page - 1)}>
              Anterior
            </Link>
          )}
          <span className="muted">Página {page}</span>
          {rows.length > size && (
            <Link className="btn-secondary" href={url(filter, page + 1)}>
              Siguiente
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
