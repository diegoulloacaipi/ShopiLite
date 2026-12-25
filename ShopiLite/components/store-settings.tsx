"use client";
import { fonts, transitions, type storefront } from "@/lib/storefront";
import type { FooterSettings } from "@/lib/footer";
import FooterEditor from "./footer-editor";
import { useState } from "react";
import { api, errorText } from "./common";
import { Upload } from "lucide-react";
import { palettes } from "@/lib/theme";
import { useRouter } from "next/navigation";
import Link from "next/link";
export default function StoreSettings({
  initial,
  products,
  site,
  indexable,
}: {
  site: string;
  indexable: boolean;
  products: {
    id: string;
    title: string;
    active: boolean;
    price: number;
    compareAtPrice: number | null;
  }[];
  initial: ReturnType<typeof storefront> & {
    footer: FooterSettings;
    slides: { productId: string; headline: string }[];
    logo: string;
    primaryColor: string;
    sidebarColor: string;
    accentColor: string;
    name: string;
    seoCity: string;
    seoTitle: string;
    seoDescription: string;
    googleVerification: string;
    heroTitle: string;
    heroSubtitle: string;
    heroImage: string;
  };
}) {
  const router = useRouter();
  const [data, setData] = useState(initial),
    [error, setError] = useState(""),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  const { slides } = data;

  function updateSlides(next: typeof slides) {
    setMsg("");
    setData({ ...data, slides: next });
  }
  function move(index: number, offset: number) {
    const next = [...slides];
    next.splice(index + offset, 0, ...next.splice(index, 1));
    updateSlides(next);
  }
  return (
    <form
      onChange={() => setMsg("")}
      className="card max-w-2xl space-y-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        try {
          await api("/api/admin/settings", "PUT", data);
          router.refresh();
          setMsg("Cambios guardados.");
        } catch (e) {
          setError(errorText(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      {(
        [
          ["name", "Nombre de la tienda"],
          ["heroTitle", "Título de bienvenida"],
          ["heroSubtitle", "Subtítulo"],
          ["heroImage", "Fondo de bienvenida · URL de imagen (opcional)"],
        ] as const
      ).map(([k, label]) => (
        <label className="block" key={k}>
          <span className="label">{label}</span>
          <input
            className="field"
            required={k === "name" || k === "heroTitle"}
            placeholder={
              k === "heroImage"
                ? "Por defecto se muestra el fondo de alimento para perros y gatos"
                : undefined
            }
            value={data[k]}
            onChange={(e) => setData({ ...data, [k]: e.target.value })}
          />
        </label>
      ))}
      <label className="block">
        <span className="label">Tipografía de bienvenida</span>
        <select
          className="field"
          value={data.heroFont}
          onChange={(e) => setData({ ...data, heroFont: e.target.value })}
        >
          {Object.entries(fonts).map(([key, font]) => (
            <option key={key} value={key}>
              {font.label}
            </option>
          ))}
        </select>
      </label>
      <p
        className="break-words rounded-xl bg-pine p-5 text-center text-3xl font-black text-white"
        style={{
          fontFamily: fonts[data.heroFont as keyof typeof fonts]?.family,
        }}
      >
        {data.heroTitle}
      </p>
      {(["heroImage", "logo"] as const).map((key) => (
        <div key={key} className="flex flex-wrap items-center gap-3">
          {key === "logo" && data.logo && (
            <img
              src={data.logo}
              className="w-14 h-14 object-contain"
              alt="Vista previa del logo"
            />
          )}
          <label className="btn-secondary cursor-pointer">
            <Upload size={16} /> {key === "logo" ? "Subir logo" : "Subir fondo"}
            <input
              className="hidden"
              disabled={busy}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                e.target.value = "";
                setError("");
                setBusy(true);
                try {
                  const f = new FormData();
                  f.append("file", file);
                  const r = await api<{ url: string }>(
                    "/api/upload",
                    "POST",
                    f,
                  );
                  setData((d) => ({ ...d, [key]: r.url }));
                } catch (e) {
                  setError(errorText(e));
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>

          {key === "logo" && data.logo && (
            <button
              type="button"
              className="btn-danger"
              onClick={() => setData({ ...data, logo: "" })}
            >
              Quitar logo
            </button>
          )}
        </div>
      ))}
      <p className="muted">
        PNG, JPG o WebP de hasta 5 MB. Usa un logo cuadrado para la tienda, el
        panel y el icono de la pestaña. Se publica al guardar.
      </p>
      <fieldset disabled={busy} className="space-y-3 border-t pt-4">
        <legend className="font-semibold">Slider de portada</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            <span className="label">Cambio automático (2–60 s)</span>
            <input
              className="field"
              type="number"
              min={2}
              max={60}
              required
              value={data.sliderSeconds || ""}
              onChange={(e) =>
                setData({ ...data, sliderSeconds: Number(e.target.value) })
              }
            />
          </label>
          <label>
            <span className="label">Duración del efecto (100–1500 ms)</span>
            <input
              className="field"
              type="number"
              min={100}
              max={1500}
              required
              disabled={data.transitionType === "none"}
              value={data.transitionMs || ""}
              onChange={(e) =>
                setData({ ...data, transitionMs: Number(e.target.value) })
              }
            />
          </label>
        </div>
        <label className="block">
          <span className="label">Transición</span>
          <select
            className="field"
            value={data.transitionType}
            onChange={(e) =>
              setData({
                ...data,
                transitionType: e.target.value,
                transitionMs:
                  e.target.value === "none"
                    ? initial.transitionMs
                    : data.transitionMs,
              })
            }
          >
            {Object.entries(transitions).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <p className="muted">
          Elige hasta 10 productos. Las ofertas muestran ambos precios. La
          bienvenida siempre aparece encima del slider.
        </p>
        {slides.map((slide, i) => {
          const product = products.find((p) => p.id === slide.productId);
          return (
            <div
              key={slide.productId}
              className="space-y-2 rounded-xl border p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <strong className="mr-auto">
                  {i + 1}. {product?.title} {!product?.active && "(oculto)"}
                </strong>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={!i}
                  onClick={() => move(i, -1)}
                >
                  Subir
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={i === slides.length - 1}
                  onClick={() => move(i, 1)}
                >
                  Bajar
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() =>
                    updateSlides(slides.filter((row) => row !== slide))
                  }
                >
                  Quitar
                </button>
              </div>
              <input
                className="field"
                aria-label={"Título promocional " + (i + 1)}
                placeholder="Franja promocional · ej. 30% de descuento"
                maxLength={80}
                value={slide.headline}
                onChange={(e) =>
                  updateSlides(
                    slides.map((row) =>
                      row === slide
                        ? { ...row, headline: e.target.value }
                        : row,
                    ),
                  )
                }
              />
            </div>
          );
        })}
        <select
          className="field"
          aria-label="Añadir producto destacado"
          disabled={slides.length >= 10}
          value=""
          onChange={(e) =>
            updateSlides([
              ...slides,
              { productId: e.target.value, headline: "" },
            ])
          }
        >
          <option value="" disabled>
            Añadir producto destacado…
          </option>
          {products
            .filter(
              (p) => p.active && !slides.some((row) => row.productId === p.id),
            )
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
                {(p.compareAtPrice ?? 0) > p.price ? " · Oferta" : ""}
              </option>
            ))}
        </select>
      </fieldset>
      <fieldset className="space-y-4 border-t pt-4">
        <legend className="font-semibold">Taxi Mascota</legend>
        <label className="block">
          <span className="label">WhatsApp para reservas</span>
          <input
            type="tel"
            className="field"
            maxLength={40}
            placeholder="+56 9 1234 5678"
            value={data.taxiPhone}
            onChange={(e) => setData({ ...data, taxiPhone: e.target.value })}
          />
        </label>
        <p className="muted">
          Si lo dejas vacío, se usará el celular de contacto de la tienda. El
          anuncio necesita un celular chileno válido para aparecer.
        </p>
      </fieldset>
      <fieldset className="space-y-4 border-t pt-4">
        <legend className="font-semibold">Contacto público</legend>
        {(
          [
            ["address", "Dirección", "text", 250],
            ["phone", "Teléfono de contacto", "tel", 40],
            ["email", "Correo electrónico", "email", 254],
            ["mapUrl", "Ubicación · enlace HTTPS al mapa", "url", 2048],
          ] as const
        ).map(([key, label, type, max]) => (
          <label key={key} className="block">
            <span className="label">{label}</span>
            <input
              type={type}
              maxLength={max}
              className="field"
              value={data[key]}
              onChange={(e) => setData({ ...data, [key]: e.target.value })}
            />
          </label>
        ))}
      </fieldset>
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
          <span className="label">Descripción de la portada en buscadores</span>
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
      <FooterEditor
        footer={data.footer}
        name={data.name}
        logo={data.logo}
        onChange={(footer) => {
          setMsg("");
          setData({ ...data, footer });
        }}
      />
      <fieldset className="space-y-4 border-t pt-4">
        <legend className="font-semibold">Colores de la tienda</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(palettes).map(([name, colors]) => (
            <button
              type="button"
              key={name}
              className="btn-secondary"
              onClick={() => {
                setMsg("");
                setData({
                  ...data,
                  storePrimary: colors.primaryColor,
                  storeDark: colors.sidebarColor,
                  storeAccent: colors.accentColor,
                });
              }}
            >
              <span
                className="size-4 rounded-full"
                style={{ background: colors.primaryColor }}
              />
              {name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-5">
          {(
            [
              ["storePrimary", "Botones y enlaces"],
              ["storeDark", "Fondo de bienvenida"],
              ["storeAccent", "Fondos y destacados"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="label">
              {label}
              <input
                className="mt-2 block w-full cursor-pointer"
                type="color"
                value={data[key]}
                onChange={(e) => setData({ ...data, [key]: e.target.value })}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-4 border-t pt-4">
        <legend className="font-semibold">Colores de administración</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(palettes).map(([name, colors]) => (
            <button
              type="button"
              key={name}
              className="btn-secondary"
              onClick={() => {
                setMsg("");
                setData({ ...data, ...colors });
              }}
            >
              <span
                className="w-4 h-4 rounded-full"
                style={{ background: colors.primaryColor }}
              />
              {name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-5">
          {(
            [
              ["primaryColor", "Botones"],
              ["sidebarColor", "Menú lateral"],
              ["accentColor", "Selección e iconos"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="label">
              {label}
              <input
                className="block mt-2 w-full cursor-pointer"
                type="color"
                value={data[key]}
                onChange={(e) => setData({ ...data, [key]: e.target.value })}
              />
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p className="error">{error}</p>}
      {msg && <p className="success">{msg}</p>}
      <div className="flex gap-2">
        <button disabled={busy} className="btn-primary">
          Guardar cambios
        </button>
        <Link href="/" className="btn-secondary">
          Ver tienda
        </Link>
      </div>
    </form>
  );
}
