import { PackageOpen } from "lucide-react";
import { statusLabels } from "@/lib/format";
export function Status({ status }: { status: keyof typeof statusLabels }) {
  const colors = {
    PENDING: "bg-amber-100 text-amber-800",
    PAID: "bg-emerald-100 text-emerald-800",
    PREPARING: "bg-sky-100 text-sky-800",
    DELIVERED: "bg-teal-100 text-teal-800",
    SHIPPED: "bg-slate-100 text-slate-700",
    CANCELLED: "bg-red-100 text-red-700",
  };
  return (
    <span className={"badge " + colors[status]}>{statusLabels[status]}</span>
  );
}
export function ProductImage({
  url,
  title,
  className = "",
}: {
  url?: string;
  title: string;
  className?: string;
}) {
  return url ? (
    <img src={url} alt={title} className={"object-cover " + className} />
  ) : (
    <div
      className={
        "grid place-items-center bg-emerald-50 text-emerald-700 " + className
      }
    >
      <PackageOpen size={44} />
    </div>
  );
}
export async function api<T = Record<string, unknown>>(
  url: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers:
      body instanceof FormData
        ? {}
        : body !== undefined
          ? { "Content-Type": "application/json" }
          : {},
    body:
      body instanceof FormData
        ? body
        : body === undefined
          ? undefined
          : JSON.stringify(body),
  });
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("Respuesta inesperada del servidor.");
  }
  if (!res.ok)
    throw new Error(data.error || "No se pudo completar la operación.");
  return data as T;
}
export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Ocurrió un error.";
