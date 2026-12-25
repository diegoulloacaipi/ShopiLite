"use client";

import type { OrderStatus } from "@prisma/client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { availableStatuses, type NextStatus } from "@/lib/order-status";
import { statusLabels } from "@/lib/format";
import { api, errorText } from "./common";

export default function OrderState({
  id,
  number,
  status,
  issue,
}: {
  id: string;
  number: string;
  status: OrderStatus;
  issue: boolean;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [next, setNext] = useState<NextStatus>("PREPARING");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const options = availableStatuses(status, issue);
  if (!options.length) return null;
  const cancel = next === "CANCELLED";
  async function save() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api("/api/orders/" + id, "PATCH", {
        status: next,
        previousStatus: status,
        cancellationReason: cancel ? reason.trim() : undefined,
      });
      dialog.current?.close();
      startTransition(() => router.refresh());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        disabled={busy || refreshing}
        className={
          "min-h-11 grow " +
          (status === "SHIPPED" ? "btn-primary" : "btn-secondary")
        }
        onClick={() => {
          setNext(options[0]);
          setReason("");
          setError("");
          dialog.current?.showModal();
        }}
      >
        {refreshing
          ? "Actualizando…"
          : status === "SHIPPED"
            ? "Confirmar entrega"
            : "Cambiar estado"}
      </button>
      <dialog
        ref={dialog}
        aria-label={"Cambiar estado de " + number}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        className="m-auto max-h-[90dvh] overflow-y-auto overscroll-contain w-[92vw] max-w-md whitespace-normal rounded-2xl p-0 text-left text-ink shadow-xl backdrop:bg-black/50"
      >
        <form
          className="space-y-4 p-4 sm:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <h2 className="text-xl font-bold">Orden {number}</h2>
          <p>Estado actual · {statusLabels[status]}</p>
          <label className="block">
            <span className="label">Nuevo estado</span>
            <select
              className="field"
              disabled={busy}
              value={next}
              onChange={(e) => {
                setNext(e.target.value as NextStatus);
                setError("");
              }}
            >
              {options.map((value) => (
                <option key={value} value={value}>
                  {statusLabels[value]}
                </option>
              ))}
            </select>
          </label>
          {cancel && (
            <>
              <label className="block">
                <span className="label">
                  Motivo de cancelación (obligatorio)
                </span>
                <textarea
                  required
                  disabled={busy}
                  maxLength={1000}
                  rows={4}
                  className="field"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <p className="text-sm text-red-800">
                {issue
                  ? "No se descontó stock."
                  : status === "SHIPPED"
                    ? "El pedido ya salió. El stock no se repondrá automáticamente."
                    : "Se repondrá el stock descontado."}{" "}
                La cancelación es definitiva. Gestiona el reembolso por
                separado.
              </p>
            </>
          )}
          {next === "DELIVERED" && (
            <p className="muted">
              Confirma que el cliente recibió el pedido. Este estado es
              definitivo.
            </p>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2 max-sm:[&>button]:w-full">
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Volver
            </button>
            <button
              className={cancel ? "btn-danger" : "btn-primary"}
              disabled={busy || (cancel && !reason.trim())}
            >
              {busy
                ? "Guardando…"
                : cancel
                  ? "Confirmar cancelación"
                  : next === "DELIVERED"
                    ? "Marcar entregado"
                    : "Guardar estado"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
