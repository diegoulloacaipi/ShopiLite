"use client";
import { useState } from "react";
import { Truck } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { Order } from "@prisma/client";
import type { Point, Sector } from "@/lib/delivery";
import { nearestFirst } from "@/lib/route-plan";
import { statusLabels } from "@/lib/format";
import { displayDay } from "@/lib/pricing";
import DeliveryLinks from "./delivery-links";
import OrderState from "./order-state";
const SectorMap = dynamic(() => import("./sector-map"), { ssr: false });
type Row = Pick<
  Order,
  | "id"
  | "orderNumber"
  | "status"
  | "customerName"
  | "customerPhone"
  | "shippingAddress"
  | "shippingCity"
  | "shippingSector"
  | "shippingLat"
  | "shippingLng"
  | "shippingNotes"
  | "inventoryIssue"
> & { group: string; review: boolean; day: string; point: Point | null };
export default function Planner({
  orders,
  origin,
  sectors,
}: {
  orders: Row[];
  origin: Point | null;
  sectors: Sector[];
}) {
  const [sector, setSector] = useState(""),
    [day, setDay] = useState(""),
    [status, setStatus] = useState("");
  const names = Array.from(new Set(orders.map((o) => o.group))).sort((a, b) =>
    a.localeCompare(b, "es"),
  );
  const filtered = orders.filter(
    (o) =>
      (!sector || o.group === sector) &&
      (!day || o.day === day) &&
      (!status || o.status === status),
  );
  const groups = names
    .map((name, i) => ({
      name,
      color: "hsl(" + (Math.round(i * 137.5) % 360) + ",75%,36%)",
      rows: nearestFirst(
        filtered.filter((o) => o.group === name),
        origin,
      ),
    }))
    .filter((g) => g.rows.length);
  const stops = groups.flatMap((g) =>
    g.rows.flatMap((o, i) =>
      o.point
        ? [
            {
              ...o.point,
              label: g.name + " · " + (i + 1) + " · " + o.orderNumber,
              color: g.color,
            },
          ]
        : [],
    ),
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Planificador de reparto</h1>
        <Link
          className="btn-primary no-print min-h-12"
          href={"/admin/modo-reparto?" + new URLSearchParams({ sector, day })}
        >
          <Truck size={20} />
          Modo reparto
        </Link>
        <button
          className="btn-secondary no-print"
          onClick={() => window.print()}
          disabled={!filtered.length}
        >
          Imprimir hoja de reparto
        </button>
      </div>
      <div className="card grid gap-3 p-4 sm:grid-cols-3 no-print">
        <label>
          <span className="label">Sector</span>
          <select
            className="field"
            value={sector}
            onChange={(e) => setSector(e.target.value)}
          >
            <option value="">Todos los sectores</option>
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Fecha del pedido</span>
          <input
            className="field"
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        </label>
        <label>
          <span className="label">Estado</span>
          <select
            className="field"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Todos los activos</option>
            {(["PAID", "PREPARING", "SHIPPED"] as const).map((s) => (
              <option key={s} value={s}>
                {statusLabels[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="font-semibold">
        {filtered.length} pedidos · {groups.length} sectores ·{" "}
        {filtered.filter((o) => o.review).length} por revisar
      </p>
      {!filtered.length ? (
        <p className="card p-6">No hay pedidos activos para esta selección.</p>
      ) : (
        <>
          <p className="muted no-print">
            Orden sugerido por cercanía en línea recta dentro de cada sector,
            sin considerar calles ni tráfico. Los pedidos sin coordenadas
            aparecen al final y no se muestran en el mapa.
          </p>
          {!!stops.length && (
            <SectorMap origin={origin} sectors={sectors} stops={stops} />
          )}
          {groups.map((g) => (
            <section key={g.name} className="card p-4">
              <h2
                className="border-l-4 pl-3 text-xl font-bold"
                style={{ borderColor: g.color }}
              >
                {g.name} · {g.rows.length}
              </h2>
              {g.rows.map((o, i) => (
                <article
                  key={o.id}
                  className="flex break-inside-avoid flex-wrap items-center justify-between gap-3 border-b py-4 [overflow-wrap:anywhere]"
                >
                  <div>
                    <Link
                      className="font-bold underline"
                      href={"/admin/ordenes/" + o.id}
                    >
                      {i + 1}. {o.orderNumber}
                    </Link>{" "}
                    · {displayDay(o.day)} · {statusLabels[o.status]}
                    <p className="font-semibold">
                      {o.shippingAddress}, {o.shippingCity}
                    </p>
                    <p>
                      {o.customerName} · {o.customerPhone}
                    </p>
                    {o.shippingNotes && <p>{o.shippingNotes}</p>}
                    {o.review && (
                      <p className="font-semibold text-amber-800">
                        Revisar ubicación antes de salir
                        {o.shippingSector &&
                          " · Sector indicado por el cliente: " +
                            o.shippingSector}
                      </p>
                    )}
                    {o.inventoryIssue && (
                      <p className="error">Problema de stock · No despachar</p>
                    )}
                  </div>
                  <div className="no-print flex flex-wrap gap-2">
                    {!o.inventoryIssue && <DeliveryLinks order={o} />}
                    <OrderState
                      id={o.id}
                      number={o.orderNumber}
                      status={o.status}
                      issue={o.inventoryIssue}
                    />
                  </div>
                </article>
              ))}
            </section>
          ))}
        </>
      )}
    </div>
  );
}
