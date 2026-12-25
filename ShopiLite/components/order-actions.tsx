"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Printer, Copy, Truck, PackageCheck } from "lucide-react";
import { api, errorText } from "./common";
export default function OrderActions({
  id,
  status,
  label,
  issue,
  canCancel,
}: {
  id: string;
  status: string;
  label: string;
  issue: boolean;
  canCancel: boolean;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  async function change(status: string) {
    setBusy(true);
    try {
      await api("/api/orders/" + id, "PATCH", { status });
      router.refresh();
      setMsg("Estado actualizado.");
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button className="btn-secondary" onClick={() => window.print()}>
        <Printer size={16} /> Imprimir
      </button>
      <button
        className="btn-secondary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(label);
            setMsg("Etiqueta copiada.");
          } catch {
            setMsg("No se pudo copiar. Usa imprimir.");
          }
        }}
      >
        <Copy size={16} /> Copiar etiqueta
      </button>
      {issue && status === "PAID" && (
        <button
          disabled={busy}
          className="btn-primary"
          onClick={async () => {
            setBusy(true);
            try {
              await api("/api/orders/" + id + "/inventory", "POST");
              router.refresh();
              setMsg("Inventario asignado.");
            } catch (e) {
              setMsg(errorText(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          Resolver stock
        </button>
      )}
      {status === "PAID" && (
        <button
          className="btn-secondary"
          disabled={busy || issue}
          onClick={() => void change("PREPARING")}
        >
          <PackageCheck size={16} /> Preparar
        </button>
      )}
      {["PAID", "PREPARING"].includes(status) && (
        <button
          className="btn-primary"
          disabled={busy || issue}
          onClick={() => void change("SHIPPED")}
        >
          <Truck size={16} /> Marcar enviado
        </button>
      )}
      {status === "PENDING" && canCancel && (
        <button
          className="btn-danger"
          disabled={busy}
          onClick={() => {
            if (confirm("¿Cancelar la orden pendiente?"))
              void change("CANCELLED");
          }}
        >
          Cancelar
        </button>
      )}
      {msg && (
        <span role="status" className="text-sm text-slate-600">
          {msg}
        </span>
      )}
    </div>
  );
}
