import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { clp, gatewayLabels } from "@/lib/format";
import Link from "next/link";
import { CheckCircle2, Clock, AlertCircle } from "lucide-react";
import ReceiptSync from "@/components/receipt-sync";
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
  const paid = !!o.paidAt && o.status !== "CANCELLED";
  return (
    <main className="mx-auto max-w-xl px-5 py-12">
      <ReceiptSync id={id} paid={paid} pending={o.status === "PENDING"} />
      <div className="card p-7 text-center sm:p-9">
        {paid ? (
          <CheckCircle2 size={56} className="mx-auto mb-5 text-pine" />
        ) : o.status === "CANCELLED" ? (
          <AlertCircle size={56} className="mx-auto mb-5 text-red-600" />
        ) : (
          <Clock size={56} className="mx-auto mb-5 text-amber-600" />
        )}
        <h1 className="page-title">
          {paid
            ? "¡Compra confirmada!"
            : o.status === "CANCELLED"
              ? "Orden cancelada"
              : "Verificando pago"}
        </h1>
        <p className="muted mt-2">
          {paid
            ? "Recibimos tu pedido."
            : o.status === "CANCELLED"
              ? "Esta orden fue cancelada."
              : "Estamos esperando la confirmación de la pasarela."}
        </p>
        <p className="mt-4 font-bold">{o.orderNumber}</p>
        <div className="my-6 space-y-3 rounded-xl bg-sand p-4 text-left">
          {o.items.map((i) => (
            <div key={i.id} className="flex justify-between gap-3 text-sm">
              <span>
                {i.quantity} × {i.titleSnapshot}
              </span>
              <b>{clp(i.quantity * i.priceSnapshot)}</b>
            </div>
          ))}
          {o.shippingZone && (
            <div className="flex flex-wrap justify-between gap-2 border-t px-3 py-3 text-sm">
              <span>Despacho · {o.shippingZone}</span>
              <strong>{o.shippingFee ? clp(o.shippingFee) : "Gratis"}</strong>
            </div>
          )}
          <div className="flex justify-between border-t pt-3 font-bold">
            <span>Total</span>
            <span>{clp(o.totalAmount)}</span>
          </div>
          <p className="muted">{gatewayLabels[o.paymentGateway]}</p>
        </div>
        {o.paymentGateway === "MANUAL_TEST" && (
          <p className="mb-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            Transacción simulada. No se cobró dinero real.
          </p>
        )}
        {o.inventoryIssue && (
          <div className="error mb-4">
            Tu pago se recibió, pero hay una incidencia de disponibilidad. La
            tienda debe revisar tu pedido.
          </div>
        )}
        <Link href="/" className="btn-primary w-full">
          Volver a la tienda
        </Link>
      </div>
    </main>
  );
}
