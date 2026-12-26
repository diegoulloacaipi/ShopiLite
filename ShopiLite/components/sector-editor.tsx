"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { Delivery, Sector } from "@/lib/delivery";
const SectorMap = dynamic(() => import("./sector-map"), { ssr: false });
export default function SectorEditor({
  value,
  onChange,
}: {
  value: Delivery;
  onChange: (value: Delivery) => void;
}) {
  const [index, setIndex] = useState(0);
  const { sectors, lat, lng } = value;
  const active = sectors[index];
  function update(patch: Partial<Sector>) {
    onChange({
      ...value,
      sectors: sectors.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    });
  }
  return (
    <details className="space-y-3 rounded-xl border p-4">
      <summary className="cursor-pointer font-bold">
        Sectores de reparto ·{" "}
        {sectors.filter((s) => s.polygon.length >= 3).length} de{" "}
        {sectors.length} delimitados
      </summary>
      <p className="muted">
        Elige un sector y toca el mapa siguiendo su perímetro. El contorno se
        cierra automáticamente desde el tercer punto. Evita cruces y
        superposiciones. Pulsa «Guardar reparto» para aplicar los
        límites.
      </p>
      <div className="flex flex-wrap gap-2">
        <select
          className="field flex-1"
          aria-label="Sector a editar"
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
        >
          {sectors.map((s, i) => (
            <option key={i} value={i}>
              {s.name} · {s.polygon.length} puntos
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn-secondary"
          disabled={sectors.length >= 60}
          onClick={() => {
            setIndex(sectors.length);
            onChange({
              ...value,
              sectors: [...sectors, { name: "Nuevo sector", polygon: [] }],
            });
          }}
        >
          Agregar sector
        </button>
      </div>
      {active && (
        <>
          <label className="block">
            <span className="label">Nombre del sector</span>
            <input
              className="field"
              required
              maxLength={60}
              value={active.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </label>
          <SectorMap
            origin={lat !== null && lng !== null ? { lat, lng } : null}
            sectors={sectors}
            selected={index}
            add={(p) => {
              if (active.polygon.length < 150)
                update({ polygon: [...active.polygon, p] });
            }}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              disabled={!active.polygon.length}
              onClick={() => update({ polygon: active.polygon.slice(0, -1) })}
            >
              Deshacer punto
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                if (confirm("¿Borrar el contorno?")) update({ polygon: [] });
              }}
            >
              Borrar contorno
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                if (confirm("¿Eliminar este sector?")) {
                  onChange({
                    ...value,
                    sectors: sectors.filter((_, i) => i !== index),
                  });
                  setIndex(0);
                }
              }}
            >
              Eliminar sector
            </button>
          </div>
          <p className="muted">
            {active.polygon.length} / 150 puntos · Sin contorno el sector queda
            pendiente de verificación.
          </p>
        </>
      )}
    </details>
  );
}
