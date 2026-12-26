import DeliveryLinks from "@/components/delivery-links";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { clp, dateCL, gatewayLabels } from "@/lib/format";
import { Status } from "@/components/common";
import OrderActions from "@/components/order-actions";
export default async function Page({
  params,
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const o = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!o || o.status === "PENDING") notFound();
  const search = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(search))
    if (
      ["status", "page", "q"].includes(key) &&
      typeof value === "string" &&
      value
    )
      query.set(key, value);
  const label = [
    o.orderNumber,
    o.customerName,
    o.customerPhone,
    o.shippingAddress,
    o.shippingCity,
    o.shippingSector,
    o.shippingNotes || "",
    ...o.items.map((i) => i.quantity + " × " + i.titleSnapshot),
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <div className="space-y-5 [overflow-wrap:anywhere]">
      <Link
        href={"/admin/ordenes?" + query}
        className="no-print inline-flex items-center gap-1 text-sm font-semibold text-pine"
      >
        <ArrowLeft size={17} /> Órdenes
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="page-title">{o.orderNumber}</h1>
            <Status status={o.status} />
          </div>
          <p className="muted mt-2">
            {dateCL(o.createdAt)} · {gatewayLabels[o.paymentGateway]}
          </p>
        </div>
        <OrderActions
          id={id}
          status={o.status}
          number={o.orderNumber}
          paid={!!o.paidAt}
          label={label}
          issue={o.inventoryIssue}
        />
      </div>
      {o.cancellationReason && (
        <section className="no-print error break-words whitespace-pre-wrap">
          <strong>Motivo de cancelación</strong>
          <p>{o.cancellationReason}</p>
        </section>
      )}
      {o.inventoryIssue && (
        <p className="error">
          Pago confirmado, pero falta stock. No se descontó inventario. Revisa
          el pedido y resuelve el incidente antes de despachar.
        </p>
      )}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.3fr_1fr]">
        <div className="card overflow-hidden">
          <h2 className="border-b p-5 font-bold">Productos</h2>
          <ul className="divide-y sm:hidden">
            {o.items.map((i) => (
              <li className="space-y-1 p-4" key={i.id}>
                <b>{i.titleSnapshot}</b>
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span>
                    {i.quantity} × {clp(i.priceSnapshot)}
                  </span>
                  <strong>{clp(i.quantity * i.priceSnapshot)}</strong>
                </div>
              </li>
            ))}
          </ul>
          <div className="table-wrap hidden sm:block">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Unidades</th>
                  <th>Precio</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id}>
                    <td>{i.titleSnapshot}</td>
                    <td>{i.quantity}</td>
                    <td>{clp(i.priceSnapshot)}</td>
                    <td>{clp(i.priceSnapshot * i.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {o.shippingZone && (
            <div className="flex flex-wrap justify-between gap-2 border-t px-3 py-3 text-sm">
              <span>Despacho · {o.shippingZone}</span>
              <strong>{o.shippingFee ? clp(o.shippingFee) : "Gratis"}</strong>
            </div>
          )}
          <div className="flex justify-between border-t p-5 text-lg font-bold">
            <span>Total</span>
            <span>{clp(o.totalAmount)}</span>
          </div>
        </div>
        <div className="card min-w-0 space-y-2 p-4 max-xl:order-first sm:p-6">
          <div className="mb-4 flex items-center gap-2 text-pine">
            <MapPin size={20} />
            <h2 className="font-bold">Etiqueta de despacho</h2>
          </div>
          <p className="text-2xl font-bold">{o.customerName}</p>
          <p className="mt-2">{o.customerPhone}</p>
          <p className="break-all text-sm text-slate-500">{o.customerEmail}</p>
          <div className="my-5 border-t" />
          <p className="text-lg font-semibold">{o.shippingAddress}</p>
          <p>{o.shippingCity}</p>
          {o.shippingSector && (
            <p>
              {o.shippingSector}
              {!o.sectorVerified && " · Revisar ubicación"}
            </p>
          )}
          <p>Chile</p>
          <DeliveryLinks order={o} />
          <div className="mt-5 rounded-lg bg-sand p-3 text-sm">
            <b>Notas:</b> {o.shippingNotes || "Sin notas de entrega"}
          </div>
        </div>
      </div>
    </div>
  );
}
