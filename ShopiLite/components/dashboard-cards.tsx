"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CreditCard,
  Package,
  PackageCheck,
  Truck,
  X,
} from "lucide-react";
import { clp, dateCL, gatewayLabels, statusLabels } from "@/lib/format";
import { Status } from "./common";

type OrderRow = {
  id: string;
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  status: keyof typeof statusLabels;
  paymentGateway: keyof typeof gatewayLabels;
  createdAt: Date;
  paidAt: Date | null;
};
type StockRow = {
  id: string;
  title: string;
  sku: string | null;
  stock: number;
};
const pageSize = 10;

export default function DashboardCards({
  today,
  month,
  preparing,
  shipped,
  low,
  limit,
}: {
  today: OrderRow[];
  month: OrderRow[];
  preparing: OrderRow[];
  shipped: OrderRow[];
  low: StockRow[];
  limit: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [index, setIndex] = useState(0);
  const [page, setPage] = useState(0);
  const total = (orders: OrderRow[]) =>
    clp(orders.reduce((sum, o) => sum + o.totalAmount, 0));
  const cards = [
    {
      name: "Ventas de hoy",
      icon: CreditCard,
      value: total(today),
      orders: today,
      sales: true,
    },
    {
      name: "Ventas del mes",
      icon: CalendarDays,
      value: total(month),
      orders: month,
      sales: true,
    },
    {
      name: "Por despachar",
      icon: PackageCheck,
      value: preparing.length,
      orders: preparing,
    },
    { name: "En envío", icon: Truck, value: shipped.length, orders: shipped },
    { name: "Bajo stock (≤ " + limit + ")", icon: Package, value: low.length },
  ];
  const current = cards[index];
  const count = current.orders?.length ?? low.length;
  const start = page * pageSize;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {cards.map(({ name, value, icon: Icon }, i) => (
          <button
            key={name}
            type="button"
            aria-haspopup="dialog"
            className="card min-w-0 p-4 text-left transition-shadow hover:shadow-md"
            onClick={() => {
              setIndex(i);
              setPage(0);
              dialog.current?.showModal();
            }}
          >
            <span className="mb-4 inline-flex rounded-xl bg-mint p-2.5 text-pine">
              <Icon size={20} />
            </span>
            <span className="block text-xs font-medium text-slate-500 sm:text-sm">
              {name}
            </span>
            <span className="mt-1 block break-words text-xl font-bold tracking-tight sm:text-2xl">
              {value}
            </span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[94vw] max-w-4xl rounded-2xl bg-white p-0 text-ink shadow-2xl backdrop:bg-slate-950/50"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between gap-3 border-b p-5">
            <div>
              <h2 id={titleId} className="text-xl font-bold">
                {current.name}
              </h2>
              <p className="muted mt-1">
                {count}{" "}
                {current.orders
                  ? count === 1
                    ? "orden"
                    : "órdenes"
                  : count === 1
                    ? "producto"
                    : "productos"}
                {current.sales && " · Total " + current.value}
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              aria-label="Cerrar"
              onClick={() => dialog.current?.close()}
            >
              <X size={18} />
            </button>
          </div>
          <div className="overflow-auto overscroll-contain">
            {!count ? (
              <p className="p-10 text-center text-slate-500">
                {current.orders
                  ? "No hay órdenes para esta selección."
                  : "No hay productos activos con stock bajo."}
              </p>
            ) : current.orders ? (
              <table className="data-table mobile-rows">
                <thead>
                  <tr>
                    <th>Orden</th>
                    <th>
                      {current.sales ? "Fecha de pago" : "Fecha de orden"}
                    </th>
                    <th>Cliente</th>
                    <th>Estado</th>
                    <th>Total</th>
                    <th>Pago</th>
                  </tr>
                </thead>
                <tbody>
                  {current.orders.slice(start, start + pageSize).map((o) => (
                    <tr key={o.id}>
                      <td data-label="Orden">
                        <Link
                          href={"/admin/ordenes/" + o.id}
                          className="font-semibold text-pine underline"
                        >
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td data-label="Fecha">
                        {dateCL(
                          current.sales && o.paidAt ? o.paidAt : o.createdAt,
                        )}
                      </td>
                      <td data-label="Cliente">{o.customerName}</td>
                      <td data-label="Estado">
                        <Status status={o.status} />
                      </td>
                      <td data-label="Total" className="font-semibold">
                        {clp(o.totalAmount)}
                      </td>
                      <td data-label="Pago">
                        {gatewayLabels[o.paymentGateway]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="data-table mobile-rows">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>SKU</th>
                    <th>Stock actual</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {low.slice(start, start + pageSize).map((p) => (
                    <tr key={p.id}>
                      <td data-label="Producto" className="font-semibold">
                        {p.title}
                      </td>
                      <td data-label="SKU">{p.sku || "—"}</td>
                      <td data-label="Stock">
                        <span
                          className={
                            p.stock === 0
                              ? "badge bg-red-100 text-red-800"
                              : "badge bg-amber-100 text-amber-800"
                          }
                        >
                          {p.stock === 0 ? "0 · Agotado" : p.stock}
                        </span>
                      </td>
                      <td>
                        <Link
                          className="btn-secondary"
                          href={"/admin/productos#stock-" + p.id}
                        >
                          Editar stock
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {count > pageSize && (
            <div className="flex items-center justify-between border-t p-3 text-sm">
              <button
                className="btn-secondary"
                disabled={!page}
                onClick={() => setPage(page - 1)}
              >
                Anterior
              </button>
              <span aria-live="polite">
                {page + 1} / {Math.ceil(count / pageSize)}
              </span>
              <button
                className="btn-secondary"
                disabled={start + pageSize >= count}
                onClick={() => setPage(page + 1)}
              >
                Siguiente
              </button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
