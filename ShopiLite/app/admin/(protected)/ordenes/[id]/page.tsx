import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MessageCircle, MapPin } from "lucide-react";
import { clp, dateCL, gatewayLabels } from "@/lib/format";
import { Status } from "@/components/common";
import OrderActions from "@/components/order-actions";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const o = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!o) notFound();
  let phone = o.customerPhone.replace(/\D/g, "");
  if (phone.length === 9) phone = "56" + phone;
  const label = [
    o.orderNumber,
    o.customerName,
    o.customerPhone,
    o.shippingAddress,
    o.shippingCommune + ", " + o.shippingCity,
    o.shippingNotes || "",
    ...o.items.map((i) => i.quantity + " × " + i.titleSnapshot),
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <div className="space-y-5">
      <Link
        href="/admin/ordenes"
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
          canCancel={!o.paymentReference}
          label={label}
          issue={o.inventoryIssue}
        />
      </div>
      {o.inventoryIssue && (
        <p className="error">
          Pago confirmado, pero falta stock. No se descontó inventario. Revisa
          el pedido y resuelve el incidente antes de despachar.
        </p>
      )}
      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <div className="card overflow-hidden">
          <h2 className="border-b p-5 font-bold">Productos</h2>
          <div className="table-wrap">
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
          <div className="flex justify-between border-t p-5 text-lg font-bold">
            <span>Total</span>
            <span>{clp(o.totalAmount)}</span>
          </div>
        </div>
        <div className="card p-6">
          <div className="mb-4 flex items-center gap-2 text-pine">
            <MapPin size={20} />
            <h2 className="font-bold">Etiqueta de despacho</h2>
          </div>
          <p className="text-2xl font-bold">{o.customerName}</p>
          <p className="mt-2">{o.customerPhone}</p>
          <p className="break-all text-sm text-slate-500">{o.customerEmail}</p>
          {phone.length >= 8 && (
            <a
              className="no-print btn-secondary mt-3"
              target="_blank"
              rel="noreferrer"
              href={"https://wa.me/" + phone}
            >
              <MessageCircle size={16} /> WhatsApp
            </a>
          )}
          <div className="my-5 border-t" />
          <p className="text-lg font-semibold">{o.shippingAddress}</p>
          <p>
            {o.shippingCommune}, {o.shippingCity}
          </p>
          <p>Chile</p>
          <div className="mt-5 rounded-lg bg-sand p-3 text-sm">
            <b>Notas:</b> {o.shippingNotes || "Sin notas de entrega"}
          </div>
        </div>
      </div>
    </div>
  );
}
