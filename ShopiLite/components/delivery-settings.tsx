import SectorEditor from "./sector-editor";
import type { Delivery } from "@/lib/delivery";
import { clp } from "@/lib/format";
export default function DeliverySettings({
  value,
  onChange,
}: {
  value: Delivery;
  onChange: (value: Delivery) => void;
}) {
  const fields = [
    ["lat", "Latitud", -90, 90, "any"],
    ["lng", "Longitud", -180, 180, "any"],
    ["freeKm", "Gratis hasta (km)", 0, 2000, "0.01"],
    ["nearKm", "Zona intermedia hasta (km)", 0.01, 2000, "0.01"],
    ["nearFee", "Tarifa intermedia (CLP)", 1, 10000000, "1"],
    ["farFee", "Tarifa lejana (CLP)", 1, 10000000, "1"],
    ["maxKm", "Límite de cobertura (km, opcional)", 0.01, 2000, "0.01"],
  ] as const;
  return (
    <fieldset className="min-w-0 space-y-4 border-t pt-4">
      <legend className="font-semibold">Reparto por distancia</legend>
      <label className="flex items-center gap-3 font-semibold">
        <input
          type="checkbox"
          className="size-5"
          checked={value.enabled}
          onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
        />
        Activar tarifas por radio
      </label>
      <p className="muted">
        Ingresa la latitud y longitud del punto fijo de salida, con su signo. El
        radio se mide en línea recta. El cliente marca el destino en el mapa.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map(([key, label, min, max, step]) => (
          <label key={key}>
            <span className="label">{label}</span>
            <input
              className="field"
              type="number"
              step={step}
              min={min}
              max={max}
              required={
                key !== "maxKm" &&
                (!["lat", "lng"].includes(key) || value.enabled)
              }
              defaultValue={value[key] ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  [key]: e.target.value === "" ? null : e.target.valueAsNumber,
                })
              }
            />
          </label>
        ))}
      </div>
      <div className="space-y-2 rounded-xl bg-sand p-4 text-sm">
        <p>
          Hasta {value.freeKm} km · <b>Gratis</b>
        </p>
        <p>
          Más de {value.freeKm} y hasta {value.nearKm} km ·{" "}
          <b>{clp(value.nearFee)}</b>
        </p>
        <p>
          Más de {value.nearKm} km
          {value.maxKm !== null ? " y hasta " + value.maxKm + " km" : ""} ·{" "}
          <b>{clp(value.farFee)}</b>
        </p>
        {value.maxKm === null ? (
          <p>
            Sin límite máximo se aceptan puntos a cualquier distancia, incluso
            fuera de Chile.
          </p>
        ) : (
          <p>Fuera de {value.maxKm} km no se aceptan pedidos.</p>
        )}
      </div>
      <SectorEditor value={value} onChange={onChange} />
    </fieldset>
  );
}
