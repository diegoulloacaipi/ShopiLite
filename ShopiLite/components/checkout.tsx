"use client";
import OfferBadge from "./offer-badge";
import { subscriberInput } from "@/lib/mobile";
import dynamic from "next/dynamic";
import { checkSector, otherSector, type Point } from "@/lib/delivery";
const DeliveryMap = dynamic(() => import("./delivery-map"), { ssr: false });
import type { Delivery } from "@/lib/delivery";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { useCart } from "./cart";
import { clp, gatewayLabels } from "@/lib/format";
import { api, errorText, ProductImage } from "./common";
type Method = {
  id: keyof typeof gatewayLabels;
  enabled: boolean;
  test: boolean;
};
const fields = [
  ["customerName", "Nombre completo", "name", "text"],
  ["customerEmail", "Correo electrónico", "email", "email"],
  ["customerPhone", "Celular", "tel-local", "tel"],
  ["shippingAddress", "Dirección exacta", "street-address", "text"],
  ["shippingCity", "Ciudad", "address-level2", "text"],
] as const;
type Quote = {
  id: string;
  shippingFee: number;
  shippingZone: string;
  distanceKm: number;
  expiresAt: string;
};
export default function Checkout({
  methods,
  delivery,
}: {
  methods: Method[];
  delivery: (Omit<Delivery, "enabled"> & Point) | null;
}) {
  const { items, ready, refreshPrices } = useCart();
  const [method, setMethod] = useState<Method["id"]>(
      methods[0]?.id || "MANUAL_TEST",
    ),
    [data, setData] = useState({
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      shippingAddress: "",
      shippingCity: "Puerto Montt",
      shippingNotes: "",
    }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [orderId, setOrderId] = useState("");
  const [destination, setDestination] = useState<Point | null>(null);
  const [sector, setSector] = useState("");
  const resultSector =
    delivery && destination
      ? checkSector(delivery.sectors, destination, sector)
      : null;
  const [quote, setQuote] = useState<Quote | null>(null);
  const [checking, setChecking] = useState(false);
  const [deliveryError, setDeliveryError] = useState("");
  useEffect(() => {
    if (!quote || orderId) return;
    const timer = setTimeout(
      () => {
        setQuote(null);
        setDeliveryError(
          "La cotización venció. Vuelve a calcular el despacho.",
        );
      },
      Math.max(0, Date.parse(quote.expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [quote, orderId]);
  async function calculate() {
    setChecking(true);
    setDeliveryError("");
    setError("");
    setQuote(null);
    try {
      const result = await api<Quote>("/api/delivery", "POST", {
        destination,
        sector,
        shippingAddress: data.shippingAddress,
        shippingCity: data.shippingCity,
      });
      setQuote(result);
    } catch (e) {
      setDeliveryError(errorText(e));
    } finally {
      setChecking(false);
    }
  }
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = subtotal + (quote?.shippingFee ?? 0);
  const needsQuote = !!delivery && !quote;
  async function submit() {
    if (needsQuote || checking || busy) return;
    setBusy(true);
    setError("");
    let id = orderId;
    try {
      if (!id) {
        const order = await api<{ id: string; totalAmount: number }>(
          "/api/orders",
          "POST",
          {
            ...data,
            customerPhone: "+569" + data.customerPhone,
            expectedTotal: total,
            destination: destination ?? undefined,
            sector: delivery ? sector : undefined,
            deliveryQuoteId: quote?.id,
            paymentGateway: method,
            items: items.map((i) => ({
              productId: i.id,
              quantity: i.quantity,
            })),
          },
        );
        if (order.totalAmount !== total) {
          throw new Error(
            "El precio cambió. Vuelve al catálogo y actualiza el carrito antes de pagar.",
          );
        }
        id = order.id;
        setOrderId(id);
      }
      try {
        localStorage.setItem("shopilite-last-order", id);
      } catch {}
      const endpoint =
        method === "MANUAL_TEST"
          ? "/api/payments/manual"
          : "/api/payments/" + method.toLowerCase() + "/init";
      const r = await api<{ url: string; token?: string }>(endpoint, "POST", {
        orderId: id,
      });
      if (r.token) {
        const form = document.createElement("form");
        form.method = "POST";
        form.action = r.url;
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = "token_ws";
        input.value = r.token;
        form.appendChild(input);
        document.body.appendChild(form);
        form.submit();
      } else window.location.assign(r.url);
    } catch (e) {
      if (!id && delivery) setQuote(null);
      refreshPrices();
      setError(errorText(e));
      setBusy(false);
    }
  }
  if (!ready)
    return (
      <main className="mx-auto max-w-6xl p-10 text-center">
        Cargando carrito…
      </main>
    );
  if (!items.length)
    return (
      <main className="mx-auto max-w-xl p-12 text-center">
        <ShoppingBag className="mx-auto mb-4 text-pine" size={48} />
        <h1 className="page-title">Tu carrito está vacío</h1>
        <Link href="/" className="btn-primary mt-5">
          Explorar productos
        </Link>
      </main>
    );
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 lg:px-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-pine"
      >
        <ArrowLeft size={17} /> Seguir comprando
      </Link>
      <h1 className="page-title mb-7">Finalizar compra</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]"
      >
        <div className="space-y-5">
          <section className="card p-5 sm:p-7">
            <h2 className="text-lg font-bold">Datos de despacho</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {fields.map(([k, label, auto, type]) => (
                <label
                  key={k}
                  className={
                    k === "customerName" || k === "shippingAddress"
                      ? "sm:col-span-2"
                      : ""
                  }
                >
                  <span className="label">{label}</span>
                  {k === "customerPhone" ? (
                    <>
                      <span className="flex items-center overflow-hidden rounded-xl border bg-slate-50 focus-within:ring-2 focus-within:ring-pine">
                        <span className="shrink-0 px-3 font-semibold">
                          +56 9
                        </span>
                        <input
                          required
                          type="tel"
                          inputMode="numeric"
                          autoComplete={auto}
                          name={k}
                          placeholder="1234 5678"
                          pattern="[0-9]{8}"
                          title="Escribe los 8 dígitos después de +56 9"
                          className="field rounded-none border-0"
                          disabled={busy || !!orderId}
                          value={data.customerPhone}
                          onChange={(e) =>
                            setData({
                              ...data,
                              customerPhone: subscriberInput(e.target.value),
                            })
                          }
                        />
                      </span>
                      <span className="mt-1 block text-xs text-slate-600">
                        Ingresa 8 dígitos o pega tu número completo.
                      </span>
                    </>
                  ) : (
                    <input
                      name={k}
                      placeholder={
                        k === "shippingAddress" ? "Calle y número" : undefined
                      }
                      required
                      disabled={
                        busy ||
                        !!orderId ||
                        (checking &&
                          (k === "shippingCity" || k === "shippingAddress"))
                      }
                      autoComplete={auto}
                      type={type}
                      className="field"
                      value={data[k]}
                      onChange={(e) => {
                        if (k === "shippingAddress" || k === "shippingCity") {
                          setDestination(null);
                          setQuote(null);
                          setDeliveryError("");
                          setError("");
                        }
                        setData({ ...data, [k]: e.target.value });
                      }}
                    />
                  )}
                </label>
              ))}
              {delivery && (
                <div className="space-y-3 rounded-xl bg-sand p-4 sm:col-span-2">
                  <p className="font-bold">Tarifa de reparto</p>
                  <p className="text-sm">
                    Hasta {delivery.freeKm} km gratis. Hasta {delivery.nearKm}{" "}
                    km, {clp(delivery.nearFee)}. Más lejos,{" "}
                    {clp(delivery.farFee)}.
                    {delivery.maxKm !== null &&
                      " Cobertura máxima de " + delivery.maxKm + " km."}
                  </p>

                  <label className="block">
                    <span className="label">Sector de entrega</span>
                    <select
                      className="field"
                      value={sector}
                      disabled={busy || checking || !!orderId}
                      onChange={(e) => {
                        setSector(e.target.value);
                        setQuote(null);
                        setDeliveryError("");
                        setError("");
                      }}
                    >
                      <option value="">Selecciona tu sector</option>
                      {[
                        ...delivery.sectors.map((s) => s.name),
                        otherSector,
                      ].map((name) => (
                        <option key={name}>{name}</option>
                      ))}
                    </select>
                  </label>
                  {resultSector && (
                    <p
                      aria-live="polite"
                      className={
                        sector && !resultSector.valid ? "error" : "muted"
                      }
                    >
                      {resultSector.matches.length > 0 &&
                        "Sector detectado · " +
                          resultSector.matches.map((s) => s.name).join(" / ") +
                          ". "}
                      {!sector
                        ? "Selecciona el sector correspondiente."
                        : !resultSector.valid
                          ? "El punto no coincide con el sector. Corrige la selección o mueve el punto."
                          : !resultSector.verified
                            ? "No pudimos verificar el sector de forma automática. Revisa la dirección y el punto."
                            : ""}
                    </p>
                  )}
                  <DeliveryMap
                    lat={delivery.lat}
                    lng={delivery.lng}
                    disabled={busy || checking || !!orderId}
                    point={destination}
                    onChange={(point) => {
                      setDestination(point);
                      setQuote(null);
                      setDeliveryError("");
                      setError("");
                    }}
                  />
                  <button
                    type="button"
                    className="btn-secondary w-full"

                    onClick={calculate}
                    disabled={
                      busy ||
                      checking ||
                      !!orderId ||
                      !resultSector?.valid ||
                      !destination ||
                      !data.shippingAddress.trim() ||
                      !data.shippingCity.trim()
                    }
                  >
                    {checking
                      ? "Calculando despacho…"
                      : quote
                        ? "Recalcular despacho"
                        : "Calcular despacho"}
                  </button>
                  <div aria-live="polite">
                    {quote && (
                      <p className="success">
                        {quote.shippingZone} ·{" "}
                        {quote.distanceKm.toLocaleString("es-CL")} km aprox. ·{" "}
                        <b>
                          {quote.shippingFee
                            ? clp(quote.shippingFee)
                            : "Despacho gratis"}
                        </b>
                      </p>
                    )}
                    {deliveryError && <p className="error">{deliveryError}</p>}
                  </div>
                </div>
              )}
              <label className="sm:col-span-2">
                <span className="label">Notas de despacho (opcional)</span>
                <textarea
                  disabled={busy || !!orderId}
                  className="field"
                  rows={3}
                  placeholder="Departamento, referencia o instrucciones de entrega"
                  value={data.shippingNotes}
                  onChange={(e) =>
                    setData({ ...data, shippingNotes: e.target.value })
                  }
                />
              </label>
            </div>
          </section>
          <section className="card p-5 sm:p-7">
            <h2 className="text-lg font-bold">Método de pago</h2>
            <div className="mt-4 space-y-3">
              {methods.map((m) => (
                <label
                  key={m.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${method === m.id ? "border-pine bg-mint" : "border-slate-200"}`}
                >
                  <input
                    disabled={busy || !!orderId}
                    type="radio"
                    name="payment"
                    checked={method === m.id}
                    onChange={() => setMethod(m.id)}
                    className="accent-pine"
                  />
                  <CreditCard className="text-pine" size={23} />
                  <div className="flex-1">
                    <p className="font-semibold">{gatewayLabels[m.id]}</p>
                    <p className="muted">
                      {m.id === "MANUAL_TEST"
                        ? "Simulación local sin dinero real"
                        : m.test
                          ? "Integración de prueba"
                          : "Pago en la pasarela externa"}
                    </p>
                  </div>
                  {m.test && (
                    <span className="badge bg-white text-pine">Pruebas</span>
                  )}
                </label>
              ))}
              {!methods.length && (
                <p className="error">No hay métodos de pago disponibles.</p>
              )}
            </div>
          </section>
        </div>
        <aside className="card sticky top-24 p-5 sm:p-7">
          <h2 className="text-lg font-bold">Resumen de compra</h2>
          <div className="my-4 space-y-4">
            {items.map((i) => (
              <div key={i.id} className="flex items-center gap-3">
                <ProductImage
                  url={i.image}
                  title={i.title}
                  className="h-14 w-14 rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{i.title}</p>
                  <p className="muted">Cantidad: {i.quantity}</p>
                  <OfferBadge offer={i.offer} />
                </div>
                <b className="text-sm">{clp(i.price * i.quantity)}</b>
              </div>
            ))}
          </div>
          <div className="space-y-2 border-t pt-4">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{clp(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Despacho</span>
              <span>
                {!delivery
                  ? "Incluido"
                  : !quote
                    ? "Por calcular"
                    : quote.shippingFee
                      ? clp(quote.shippingFee)
                      : "Gratis"}
              </span>
            </div>
            <div className="flex justify-between border-t pt-4 text-xl font-bold">
              <span>Total</span>
              <span>{needsQuote ? "—" : clp(total)}</span>
            </div>
          </div>
          {error && (
            <p role="alert" className="error mt-4">
              {error}
            </p>
          )}
          <button
            disabled={busy || !methods.length || checking || needsQuote}
            type="submit"
            className="btn-primary mt-5 w-full py-3.5"
          >
            {needsQuote
              ? "Calcula el despacho para continuar"
              : busy
                ? "Procesando…"
                : method === "MANUAL_TEST"
                  ? "Simular pago"
                  : "Continuar al pago"}
            <ArrowRight size={18} />
          </button>
          <p className="muted mt-3 flex items-center justify-center gap-2 text-xs">
            <ShieldCheck size={16} /> No almacenamos datos de tarjetas.
          </p>
        </aside>
      </form>
    </main>
  );
}
