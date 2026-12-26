"use client";
import type { Order } from "@prisma/client";
import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Truck,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Package,
  RefreshCw,
  UserRound,
  SkipForward,
  ArrowLeft,
  TriangleAlert,
} from "lucide-react";
import DeliveryLinks from "./delivery-links";
import { api, errorText } from "./common";
import { displayDay } from "@/lib/pricing";

type Stop = Pick<
  Order,
  | "id"
  | "orderNumber"
  | "customerName"
  | "customerPhone"
  | "shippingAddress"
  | "shippingCity"
  | "shippingLat"
  | "shippingLng"
  | "shippingNotes"
  | "shippingSector"
> & {
  group: string;
  review: boolean;
  items: { quantity: number; titleSnapshot: string }[];
};

export default function Driver({
  stops,
  sector,
  day,
  demo,
  names,
}: {
  stops: Stop[];
  sector: string;
  day: string;
  demo: boolean;
  names: string[];
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [done, setDone] = useState<string[]>([]);
  const [later, setLater] = useState<string[]>([]);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const pending = stops.filter((o) => !done.includes(o.id));
  const queue = [
    ...pending.filter((o) => !later.includes(o.id)),
    ...later.flatMap((id) => pending.filter((o) => o.id === id)),
  ];
  const current = queue.find((o) => o.id === selected) ?? queue[0];
  function url(group: string) {
    const query = new URLSearchParams();
    if (group) query.set("sector", group);
    if (day) query.set("day", day);
    if (demo) query.set("demo", "1");
    return "/admin/modo-reparto?" + query;
  }
  function advance(text: string) {
    setSelected("");
    setError("");
    setMessage(text);
    window.scrollTo(0, 0);
  }
  async function confirmDelivery() {
    if (busy || !current) return;
    setBusy(true);
    setError("");
    try {
      if (!demo)
        await api("/api/orders/" + current.id, "PATCH", {
          previousStatus: "SHIPPED",
          status: "DELIVERED",
        });
      setDone((ids) => [...ids, current.id]);
      advance(
        (demo ? "Simulación completada · " : "Entrega confirmada · ") +
          current.orderNumber,
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      dialog.current?.close();
      setBusy(false);
    }
  }
  return (
    <main className="min-h-dvh bg-[#f2f6f4] pb-12 [overflow-wrap:anywhere]">
      <header className="bg-[#103d33] text-white">
        <div className="mx-auto max-w-xl px-4 pb-10 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="flex items-center gap-2 text-xl font-bold">
              <Truck aria-hidden />
              Modo reparto
            </h1>
            <Link
              className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold hover:bg-white/10"
              href="/admin/reparto"
            >
              <ArrowLeft size={16} />
              Salir
            </Link>
          </div>
          <div className="mb-2 mt-4 flex items-baseline justify-between gap-2">
            <b className="text-lg">
              {queue.length} {queue.length === 1 ? "pendiente" : "pendientes"}
            </b>
            <span className="text-sm text-emerald-100">
              {done.length} de {queue.length + done.length} completadas
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-emerald-300 transition-all"
              style={{
                width:
                  (100 * done.length) / (queue.length + done.length || 1) + "%",
              }}
            />
          </div>
        </div>
      </header>
      <div className="mx-auto -mt-5 max-w-xl space-y-4 px-4">
        <div className="card flex items-center gap-2 p-2">
          <select
            aria-label="Sector de reparto"
            className="field min-h-12 border-0 text-base font-semibold"
            value={sector}
            onChange={(e) => router.replace(url(e.target.value))}
          >
            <option value="">Todos los sectores</option>
            {sector && !names.includes(sector) && <option>{sector}</option>}
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <button
            aria-label="Actualizar pedidos"
            className="btn-secondary min-h-12"
            onClick={() => {
              setMessage("");
              setError("");
              router.refresh();
            }}
          >
            <RefreshCw size={18} />
          </button>
        </div>
        {day && (
          <p className="text-sm">
            Pedidos del {displayDay(day)} ·{" "}
            <Link
              className="underline"
              href={url(sector).replace(/day=[^&]+/, "")}
            >
              Todas las fechas
            </Link>
          </p>
        )}
        {demo && (
          <p className="rounded-xl bg-indigo-100 p-3 text-sm font-semibold text-indigo-950">
            Práctica · Las entregas se simulan en esta pantalla. No se modifican
            pedidos.
          </p>
        )}
        {message && (
          <p role="status" className="success">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {current ? (
          <>
            <article key={current.id} className="card space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="badge bg-mint text-pine">
                  <MapPin size={15} className="mr-1" />
                  {current.group}
                </span>
                <span className="text-sm font-semibold text-slate-500">
                  {current.orderNumber}
                </span>
              </div>
              <div aria-live="polite">
                <h2 className="text-2xl font-bold tracking-tight">
                  {current.shippingAddress}
                </h2>
                <p className="text-slate-600">{current.shippingCity}</p>
              </div>
              {current.review && (
                <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
                  <TriangleAlert className="shrink-0" size={18} />
                  <span>
                    Verifica la ubicación antes de salir.
                    {current.shippingSector &&
                      " Sector indicado: " + current.shippingSector + "."}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 font-semibold">
                <UserRound size={19} />
                {current.customerName}
              </div>
              {current.shippingNotes && (
                <p className="whitespace-pre-line border-l-4 border-emerald-300 pl-3 text-sm">
                  {current.shippingNotes}
                </p>
              )}
              {!demo && <DeliveryLinks order={current} />}
              <details className="border-y py-3 text-sm">
                <summary className="cursor-pointer font-semibold">
                  <Package size={17} className="mx-1 inline" />
                  Ver contenido del pedido
                </summary>
                {current.items.map((item, i) => (
                  <p className="mt-2" key={i}>
                    {item.quantity} × {item.titleSnapshot}
                  </p>
                ))}
              </details>
              <button
                className="btn-primary min-h-14 w-full text-base"
                disabled={busy}
                onClick={() => dialog.current?.showModal()}
              >
                <CheckCircle2 size={22} />
                {demo ? "Simular entrega" : "Marcar como entregado"}
              </button>
              {queue.length > 1 && (
                <button
                  className="btn-secondary min-h-12 w-full"
                  onClick={() => {
                    setLater((ids) => [
                      ...ids.filter((id) => id !== current.id),
                      current.id,
                    ]);
                    advance(
                      current.orderNumber + " queda al final del recorrido.",
                    );
                  }}
                >
                  <SkipForward size={18} />
                  Dejar para después
                </button>
              )}
            </article>
            {queue.length > 1 && (
              <details className="card p-4">
                <summary className="cursor-pointer font-semibold">
                  Otras paradas ({queue.length - 1})
                </summary>
                {queue
                  .filter((o) => o.id !== current.id)
                  .map((o) => (
                    <button
                      key={o.id}
                      className="mt-2 flex w-full items-center justify-between gap-2 border-t pt-3 text-left"
                      onClick={() => {
                        setSelected(o.id);
                        setMessage("");
                        setError("");
                        window.scrollTo(0, 0);
                      }}
                    >
                      <span>
                        <small className="block text-slate-600">
                          {o.group} · {o.orderNumber}
                        </small>
                        {o.shippingAddress}
                      </span>
                      <ChevronRight size={18} />
                    </button>
                  ))}
              </details>
            )}
            <dialog
              ref={dialog}
              className="m-auto w-[92vw] max-w-sm rounded-2xl p-5 backdrop:bg-black/50"
              aria-labelledby="confirm-title"
              onCancel={(e) => {
                if (busy) e.preventDefault();
              }}
            >
              <h2 id="confirm-title" className="text-xl font-bold">
                {demo
                  ? "¿Simular esta entrega?"
                  : "¿El cliente recibió el pedido?"}
              </h2>
              <p className="my-4">
                {current.orderNumber} · {current.customerName}
                <br />
                {current.shippingAddress}
              </p>
              {!demo && (
                <p className="mb-4 text-sm">La confirmación es definitiva.</p>
              )}
              <button
                disabled={busy}
                className="btn-primary min-h-12 w-full"
                onClick={confirmDelivery}
              >
                {busy
                  ? "Guardando…"
                  : demo
                    ? "Confirmar simulación"
                    : "Sí, confirmar entrega"}
              </button>
              <button
                disabled={busy}
                className="btn-secondary mt-2 min-h-12 w-full"
                onClick={() => dialog.current?.close()}
              >
                Volver
              </button>
            </dialog>
          </>
        ) : (
          <div className="card p-8 text-center">
            <CheckCircle2 size={46} className="mx-auto mb-3 text-pine" />
            <h2 className="text-xl font-bold">
              {done.length ? "Recorrido completado" : "Sin entregas pendientes"}
            </h2>
            <p className="muted mt-2">
              {done.length
                ? "Ya no quedan paradas en esta selección."
                : "Aquí aparecen los pedidos enviados y sin problemas de stock."}
            </p>
            {sector && (
              <Link href={url("")} className="btn-secondary mt-4">
                Ver todos los sectores
              </Link>
            )}
          </div>
        )}
        <div className="text-center">
          <Link
            className="inline-block p-3 text-sm font-semibold text-pine underline"
            href={demo ? "/admin/modo-reparto" : "/admin/modo-reparto?demo=1"}
          >
            {demo
              ? "Volver a entregas reales"
              : "Practicar con pedidos de prueba"}
          </Link>
        </div>
      </div>
    </main>
  );
}
