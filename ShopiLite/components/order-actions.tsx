"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Printer, Copy } from "lucide-react";
import OrderState from "./order-state";
import type { OrderStatus } from "@prisma/client";
import { api, errorText } from "./common";
export default function OrderActions({
  id,
  status,
  label,
  issue,
  number,
  paid,
}: {
  id: string;
  status: OrderStatus;
  label: string;
  issue: boolean;
  number: string;
  paid: boolean;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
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
      {paid && (
        <OrderState id={id} number={number} status={status} issue={issue} />
      )}
      {msg && (
        <span role="status" className="text-sm text-slate-600">
          {msg}
        </span>
      )}
    </div>
  );
}
