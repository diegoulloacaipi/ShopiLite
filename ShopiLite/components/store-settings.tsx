"use client";
import { useState } from "react";
import { api, errorText } from "./common";
import { Upload } from "lucide-react";
import { palettes } from "@/lib/theme";
import { useRouter } from "next/navigation";
import Link from "next/link";
export default function StoreSettings({
  initial,
}: {
  initial: {
    logo: string;
    primaryColor: string;
    sidebarColor: string;
    accentColor: string;
    name: string;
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
          ["heroTitle", "Título del banner"],
          ["heroSubtitle", "Subtítulo"],
          ["heroImage", "URL de imagen (opcional)"],
        ] as const
      ).map(([k, label]) => (
        <label className="block" key={k}>
          <span className="label">{label}</span>
          <input
            className="field"
            required={k === "name" || k === "heroTitle"}
            value={data[k]}
            onChange={(e) => setData({ ...data, [k]: e.target.value })}
          />
        </label>
      ))}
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
            <Upload size={16} />{" "}
            {key === "logo" ? "Subir logo" : "Subir banner"}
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
