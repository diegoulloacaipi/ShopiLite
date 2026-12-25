"use client";
import { useState } from "react";
import { CreditCard, ShieldCheck } from "lucide-react";
import { api, errorText } from "./common";
type Env = "INTEGRATION" | "PRODUCTION";
export default function PaymentSettings({
  gateway,
  enabled: initial,
  environment: initialEnv,
  configured,
}: {
  gateway: "WEBPAY" | "MERCADOPAGO";
  enabled: boolean;
  environment: Env;
  configured: boolean;
}) {
  const [enabled, setEnabled] = useState(initial),
    [environment, setEnv] = useState(initialEnv),
    [creds, setCreds] = useState<Record<string, string>>({}),
    [msg, setMsg] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const web = gateway === "WEBPAY";
  const fields = web
    ? [
        ["commerceCode", "Commerce Code"],
        ["apiKey", "API Key"],
      ]
    : [
        ["accessToken", "Access Token"],
        ["publicKey", "Public Key"],
        ["webhookSecret", "Secreto del webhook"],
      ];
  return (
    <form
      className="card space-y-5 p-5 sm:p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        setMsg("");
        try {
          await api("/api/admin/pagos", "PUT", {
            gateway,
            enabled,
            environment,
            ...creds,
          });
          setCreds({});
          setMsg("Configuración guardada.");
        } catch (e) {
          setError(errorText(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`rounded-xl p-3 ${web ? "bg-violet-100 text-violet-800" : "bg-sky-100 text-sky-800"}`}
          >
            <CreditCard size={22} />
          </span>
          <div>
            <h2 className="font-bold">
              {web ? "Webpay Plus" : "Mercado Pago"}
            </h2>
            <p className="muted">{web ? "Transbank" : "Checkout Pro"}</p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-label="Activar pasarela"
          aria-checked={enabled}
          onClick={() => setEnabled(!enabled)}
          className={`relative h-6 w-11 rounded-full ${enabled ? "bg-pine" : "bg-slate-300"}`}
        >
          <span
            className={`absolute top-1 h-4 w-4 rounded-full bg-white ${enabled ? "left-6" : "left-1"}`}
          />
        </button>
      </div>
      <label className="block">
        <span className="label">Ambiente</span>
        <select
          value={environment}
          onChange={(e) => setEnv(e.target.value as Env)}
          className="field"
        >
          <option value="INTEGRATION">Integración / pruebas</option>
          <option value="PRODUCTION">Producción</option>
        </select>
      </label>
      {fields.map(([key, label]) => (
        <label key={key} className="block">
          <span className="label">{label}</span>
          <input
            autoComplete="off"
            type="password"
            className="field"
            value={creds[key] || ""}
            onChange={(e) => setCreds({ ...creds, [key]: e.target.value })}
            placeholder="Vacío conserva el valor existente"
          />
        </label>
      ))}
      <p className="muted flex gap-2">
        <ShieldCheck size={18} className="shrink-0 text-pine" />
        {configured ? "Hay credenciales guardadas o en .env. " : ""}
        {web
          ? "En integración sin credenciales se usan las oficiales de prueba."
          : "Requiere Access Token; en producción, firma de webhook."}{" "}
        No se muestran secretos guardados.
      </p>
      {error && <p className="error">{error}</p>}
      {msg && <p className="success">{msg}</p>}
      <button disabled={busy} className="btn-primary w-full">
        {busy ? "Guardando…" : "Guardar configuración"}
      </button>
    </form>
  );
}
