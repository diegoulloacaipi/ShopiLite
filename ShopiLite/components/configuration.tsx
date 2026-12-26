"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api, errorText } from "./common";
import DeliverySettings from "./delivery-settings";
import type { Delivery } from "@/lib/delivery";

function Section({
  children,
  body,
  label,
}: {
  children: ReactNode;
  body: object;
  label: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<object | null>(null);
  return (
    <form
      className="card space-y-4 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        setSaved(null);
        try {
          await api("/api/admin/settings", "PATCH", body);
          setSaved(body);
          router.refresh();
        } catch (e) {
          setError(errorText(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy} className="min-w-0">
        {children}
      </fieldset>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" disabled={busy}>
          {busy ? "Guardando…" : label}
        </button>
        {saved === body && (
          <span role="status" className="success">
            Cambios guardados.
          </span>
        )}
      </div>
    </form>
  );
}
export default function Configuration({
  initial,
  site,
  indexable,
  delivery,
}: {
  initial: {
    seoCity: string;
    seoTitle: string;
    seoDescription: string;
    googleVerification: string;
  };
  site: string;
  indexable: boolean;
  delivery: Delivery;
}) {
  const [data, setData] = useState(initial);
  const [shipping, setShipping] = useState({ delivery });
  return (
    <>
      <Section label="Guardar reparto" body={shipping}>
        <DeliverySettings
          value={shipping.delivery}
          onChange={(delivery) => setShipping({ delivery })}
        />
      </Section>
      <Section label="Guardar SEO" body={data}>
        <fieldset className="min-w-0 space-y-3 border-t pt-4">
          <legend className="font-semibold">SEO y buscadores</legend>
          <p className="muted">
            Las fichas se generan con el nombre, la descripción, las fotos, el
            precio y el stock de cada producto.
          </p>
          <p
            className={
              indexable
                ? "success"
                : "rounded-xl bg-amber-50 p-3 text-sm text-amber-900"
            }
          >
            {indexable
              ? "La tienda permite la indexación."
              : "Indexación desactivada en este entorno. Se activa en producción con un dominio HTTPS propio en APP_URL."}
          </p>
          <label className="block">
            <span className="label">Ciudad de la tienda</span>
            <input
              className="field"
              required
              maxLength={80}
              value={data.seoCity}
              onChange={(e) => setData({ ...data, seoCity: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="label">Título de la portada en buscadores</span>
            <input
              className="field"
              placeholder="Automático según la tienda y la ciudad"
              maxLength={100}
              value={data.seoTitle}
              onChange={(e) => setData({ ...data, seoTitle: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="label">
              Descripción de la portada en buscadores
            </span>
            <textarea
              rows={3}
              className="field"
              placeholder="Deja este campo vacío para generarla automáticamente"
              maxLength={200}
              value={data.seoDescription}
              onChange={(e) =>
                setData({ ...data, seoDescription: e.target.value })
              }
            />
          </label>
          <label className="block">
            <span className="label">
              Código de Google Search Console (opcional)
            </span>
            <input
              className="field"
              placeholder="Solo el valor de content de la etiqueta HTML"
              maxLength={256}
              value={data.googleVerification}
              onChange={(e) =>
                setData({ ...data, googleVerification: e.target.value })
              }
            />
          </label>
          <p className="muted">
            En{" "}
            <a
              href="https://search.google.com/search-console/"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Search Console
            </a>
            , verifica la propiedad del sitio y envía el mapa una vez publicado.
          </p>
          <a
            className="block break-all text-sm text-pine underline"
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
          >
            {site}/sitemap.xml
          </a>
        </fieldset>
      </Section>
    </>
  );
}
