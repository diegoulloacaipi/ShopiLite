import Link from "next/link";
import { Download, ChartColumn } from "lucide-react";
import { salesReport, type ReportFilters } from "@/lib/analytics";
import { clp } from "@/lib/format";
import { displayDay } from "@/lib/pricing";
import { Status } from "@/components/common";
import PrintReport from "@/components/print-report";

const sources = {
  real: "Ventas reales",
  test: "Solo simulaciones",
  both: "Reales y simuladas",
};
export default async function Analytics({
  searchParams,
}: {
  searchParams: Promise<ReportFilters>;
}) {
  const filters = await searchParams;
  const r = await salesReport(filters);
  if (!r)
    return (
      <div className="card space-y-4 p-6">
        <p>
          Revisa el rango. La fecha inicial debe ser anterior o igual a la
          final.
        </p>
        <Link className="btn-primary" href="/admin/analitica">
          Volver al mes actual
        </Link>
      </div>
    );
  const { start, to, source, monthly } = r;
  const params = new URLSearchParams({
    from: start,
    to,
    source,
    period: monthly ? "month" : "day",
  });
  const download = (type: string) =>
    "/api/admin/analytics?" + params + "&type=" + type;
  const peak = Math.max(1, ...r.timelineRows.map((p) => p.amount));
  const pages = Math.max(1, Math.ceil(r.history.length / 20));
  const page = Math.min(
    pages,
    Math.max(1, parseInt(filters.page || "1", 10) || 1),
  );
  const stats = [
    ["Ventas con despacho", clp(r.amount)],
    ["Despachos cobrados", clp(r.shipping)],
    ["Venta de productos", clp(r.amount - r.shipping)],
    ["Órdenes con venta", r.count],
    ["Ticket promedio", clp(r.average)],
    ["Unidades vendidas", r.units],
    ["Descuentos aplicados", clp(r.discount)],
    ["Órdenes canceladas", r.cancelled + " · " + clp(r.cancelledValue)],
  ];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Analítica</h1>
          <p className="muted mt-1">
            {displayDay(start)} – {displayDay(to)} · {sources[source]} · CLP
          </p>
        </div>
        <PrintReport />
      </div>
      <form className="no-print card space-y-4 p-4" key={params.toString()}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label>
            <span className="label">Desde</span>
            <input
              required
              className="field"
              type="date"
              name="from"
              defaultValue={start}
            />
          </label>
          <label>
            <span className="label">Hasta</span>
            <input
              required
              className="field"
              type="date"
              name="to"
              defaultValue={to}
            />
          </label>
          <label>
            <span className="label">Agrupar ventas</span>
            <select
              className="field"
              name="period"
              defaultValue={monthly ? "month" : "day"}
            >
              <option value="day">Por día</option>
              <option value="month">Por mes</option>
            </select>
          </label>
          <label>
            <span className="label">Origen</span>
            <select className="field" name="source" defaultValue={source}>
              {Object.entries(sources).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary">Aplicar filtros</button>
          <Link
            href={"/admin/analitica?source=" + source}
            className="btn-secondary"
          >
            Mes actual
          </Link>
          <Link
            href={"/admin/analitica?all=1&source=" + source}
            className="btn-secondary"
          >
            Todo el historial
          </Link>
        </div>
      </form>
      {source !== "real" && (
        <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-950">
          Este informe incluye pagos simulados.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map(([name, value]) => (
          <div key={name} className="card min-w-0 p-4">
            <p className="muted">{name}</p>
            <p className="mt-2 break-words text-xl font-bold tracking-tight sm:text-2xl">
              {value}
            </p>
          </div>
        ))}
      </div>
      <p className="muted">
        Ventas por fecha de pago en Santiago, después de descuentos y sin
        órdenes canceladas. El valor cancelado no acredita un reembolso. Los
        descuentos se registran desde la incorporación de las promociones
        programadas.
      </p>
      <section className="card space-y-4 p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <ChartColumn className="text-pine" />
          Ventas por {monthly ? "mes" : "día"}
        </h2>
        {r.days > 62 && (
          <p className="muted">
            Los periodos de más de 62 días se agrupan por mes.
          </p>
        )}
        {!r.count ? (
          <p className="muted">Sin ventas en este periodo y origen.</p>
        ) : (
          <div className="max-h-80 space-y-3 overflow-auto pr-2 print:max-h-none print:overflow-visible">
            {r.timelineRows.map((t) => (
              <div
                key={t.period}
                className="grid grid-cols-[4rem_1fr_auto] items-center gap-2 text-xs sm:grid-cols-[6rem_1fr_auto] sm:text-sm"
              >
                <span>
                  {monthly
                    ? t.period.split("-").reverse().join("/")
                    : displayDay(t.period).slice(0, 5)}
                </span>
                <div className="h-3 rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-pine print:[print-color-adjust:exact]"
                    style={{ width: (t.amount / peak) * 100 + "%" }}
                  />
                </div>
                <strong className="tabular-nums">{clp(t.amount)}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section className="card min-w-0 overflow-hidden">
          <h2 className="p-5 font-bold">Productos más vendidos</h2>
          {!r.products.length ? (
            <p className="muted px-5 pb-5">Sin unidades vendidas.</p>
          ) : (
            <div className="table-wrap max-h-96 print:max-h-none print:overflow-visible">
              <table className="data-table mobile-rows">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Unidades</th>
                    <th>Ventas</th>
                  </tr>
                </thead>
                <tbody>
                  {r.products.map((p, i) => (
                    <tr key={i}>
                      <td className="!whitespace-normal break-words">
                        {i + 1}. {p.title}
                      </td>
                      <td data-label="Unidades">{p.units}</td>
                      <td data-label="Ventas">{clp(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="card p-5">
          <h2 className="font-bold">Medios de pago</h2>
          {r.payments.map((p) => (
            <div
              key={p.method}
              className="mt-4 flex flex-wrap justify-between gap-2 border-t pt-3 text-sm"
            >
              <span>
                {p.method} ({p.count})
              </span>
              <strong>{clp(p.amount)}</strong>
            </div>
          ))}
          {!r.payments.length && (
            <p className="muted mt-3">Sin pagos contabilizados.</p>
          )}
        </section>
      </div>
      <section className="card no-print p-5">
        <h2 className="font-bold">Informes financieros</h2>
        <p className="muted mb-4 mt-1">
          Descarga el periodo filtrado completo en CSV para Excel.
        </p>
        <div className="flex flex-wrap gap-2">
          {Object.entries({
            resumen: "Resumen",
            ventas: "Ventas",
            pagos: "Medios de pago",
            productos: "Productos",
            ordenes: "Órdenes",
          }).map(([key, label]) => (
            <a key={key} href={download(key)} className="btn-secondary">
              <Download size={16} />
              {label}
            </a>
          ))}
        </div>
      </section>
      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 font-bold">
          Historial de órdenes ({r.history.length})
        </h2>
        <p className="muted p-5 pt-1">
          Fecha de pago o de creación si no se confirmó el pago. Página {page}{" "}
          de {pages}.
        </p>
        <div className="table-wrap">
          <table className="data-table mobile-rows">
            <thead>
              <tr>
                <th>Orden</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th>Pago</th>
                <th>Importe</th>
              </tr>
            </thead>
            <tbody>
              {r.history.slice((page - 1) * 20, page * 20).map((o) => (
                <tr key={o.id}>
                  <td data-label="Orden">
                    <Link
                      className="font-bold text-pine"
                      href={"/admin/ordenes/" + o.id}
                    >
                      {o.number}
                    </Link>
                  </td>
                  <td data-label="Fecha">{o.date}</td>
                  <td data-label="Estado">
                    <Status status={o.status} />
                  </td>
                  <td data-label="Pago">{o.method}</td>
                  <td data-label="Importe">{clp(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <nav className="no-print flex gap-2 p-4">
            {page > 1 && (
              <Link
                className="btn-secondary"
                href={"?" + params + "&page=" + (page - 1)}
              >
                Anterior
              </Link>
            )}
            {page < pages && (
              <Link
                className="btn-secondary"
                href={"?" + params + "&page=" + (page + 1)}
              >
                Siguiente
              </Link>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}
