"use client";
import { useState } from "react";
import { Tags } from "lucide-react";
import { api, errorText } from "./common";
import {
  chileDay,
  discountedPrice,
  displayDay,
  type Schedule,
} from "@/lib/pricing";
import { clp } from "@/lib/format";
type Item = Schedule & { id: string; title: string; price: number };
export function ScheduleLabel({ item }: { item: Item }) {
  const {
    discountPercent: percent,
    discountStart: start,
    discountEnd: end,
  } = item;
  if (!percent || !start || !end) return null;
  const day = chileDay();
  return (
    <p className="mt-2 whitespace-normal text-xs font-semibold text-pine">
      {day < start ? "Programado" : day > end ? "Finalizado" : "Activo"} · −
      {percent}% · {clp(discountedPrice(item.price, percent))}
      <br />
      {displayDay(start)} – {displayDay(end)}
    </p>
  );
}
export function Discounts({
  items,
  visible,
  selected,
  setSelected,
  onSaved,
}: {
  items: Item[];
  visible: Item[];
  selected: string[];
  setSelected: (value: string[]) => void;
  onSaved: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [percent, setPercent] = useState("10"),
    [start, setStart] = useState(chileDay()),
    [end, setEnd] = useState(chileDay());
  const chosen = items.filter((p) => selected.includes(p.id));
  const existing = chosen.some(
    (p) => p.discountEnd && p.discountEnd >= chileDay(),
  );
  async function apply(remove: boolean) {
    if (busy || !chosen.length) return;
    if (
      remove &&
      !confirm("¿Quitar los descuentos de los productos seleccionados?")
    )
      return;
    if (
      !remove &&
      existing &&
      !confirm(
        "Se reemplazarán los descuentos vigentes o programados de esta selección. ¿Continuar?",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/discounts", "PUT", {
        ids: chosen.map((p) => p.id),
        schedule: remove
          ? null
          : {
              discountStart: start,
              discountEnd: end,
              discountPercent: Number(percent),
            },
      });
      await onSaved();
      setSelected([]);
      setOpen(false);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          className="btn-secondary"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Tags size={18} />
          {open ? "Cerrar descuentos" : "Programar descuento"} ({chosen.length})
        </button>
        <div className="flex flex-wrap gap-3 text-sm font-semibold text-pine">
          <button
            type="button"
            onClick={() => setSelected(visible.map((p) => p.id))}
          >
            Seleccionar filtrados
          </button>
          {chosen.length > 0 && (
            <button type="button" onClick={() => setSelected([])}>
              Limpiar selección
            </button>
          )}
        </div>
      </div>
      {open && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void apply(false);
          }}
          className="mt-4 space-y-4 border-t pt-4"
        >
          <p className="muted">
            Marca los productos en la lista. Se aplica sobre el precio actual,
            sin acumular descuentos. Ambas fechas están incluidas, en horario de
            Santiago.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label>
              <span className="label">Descuento (%)</span>
              <input
                className="field"
                type="number"
                required
                min="1"
                max="99"
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
              />
            </label>
            <label>
              <span className="label">Desde</span>
              <input
                className="field"
                type="date"
                required
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label>
              <span className="label">Hasta</span>
              <input
                className="field"
                type="date"
                required
                min={start > chileDay() ? start : chileDay()}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
          </div>
          <ul className="max-h-44 divide-y overflow-auto text-sm">
            {chosen.map((p) => (
              <li
                className="flex flex-wrap justify-between gap-2 py-2"
                key={p.id}
              >
                <span>{p.title}</span>
                <strong>
                  {clp(p.price)} →{" "}
                  {clp(discountedPrice(p.price, Number(percent)))}
                </strong>
              </li>
            ))}
          </ul>
          {existing && (
            <p className="muted">
              La selección incluye descuentos activos o programados.
            </p>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button disabled={!chosen.length || busy} className="btn-primary">
              Aplicar descuento
            </button>
            <button
              type="button"
              className="btn-danger"
              disabled={busy || !chosen.some((p) => p.discountPercent)}
              onClick={() => void apply(true)}
            >
              Quitar descuento
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
