import type { FooterSettings } from "@/lib/footer";
import StoreFooter from "./store-footer";

export default function FooterEditor({
  footer,
  name,
  logo,
  onChange,
}: {
  footer: FooterSettings;
  name: string;
  logo: string;
  onChange: (value: FooterSettings) => void;
}) {
  const { links } = footer;
  function update(patch: Partial<FooterSettings>) {
    onChange({ ...footer, ...patch });
  }
  return (
    <fieldset className="min-w-0 space-y-4 border-t pt-4">
      <legend className="font-semibold">Pie de página</legend>
      {(
        [
          ["message", "Mensaje de la tienda", 240],
          ["hours", "Horario de atención", 160],
          ["note", "Texto inferior", 180],
        ] as const
      ).map(([key, label, max]) => (
        <label className="block" key={key}>
          <span className="label">{label}</span>
          <textarea
            rows={2}
            className="field"
            maxLength={max}
            value={footer[key]}
            onChange={(e) => update({ [key]: e.target.value })}
          />
        </label>
      ))}
      <label className="flex items-center gap-3 text-sm font-semibold">
        Color de fondo
        <input
          type="color"
          className="h-11 w-16 cursor-pointer"
          value={footer.background}
          onChange={(e) => update({ background: e.target.value })}
        />
      </label>
      {(
        [
          ["showLogo", "Mostrar logo"],
          ["showAdmin", "Mostrar enlace a Administración"],
        ] as const
      ).map(([key, label]) => (
        <label className="flex items-center gap-2 text-sm" key={key}>
          <input
            className="size-5 shrink-0 accent-pine"
            type="checkbox"
            checked={footer[key]}
            onChange={(e) => update({ [key]: e.target.checked })}
          />
          {label}
        </label>
      ))}
      <p className="muted">
        Agrega hasta cinco enlaces a redes sociales u otras páginas. Usa
        direcciones que comiencen con https://
      </p>
      {links.map((link, index) => (
        <div
          className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.5fr_auto]"
          key={index}
        >
          {(["label", "url"] as const).map((key) => (
            <input
              className="field"
              key={key}
              required
              type={key === "url" ? "url" : "text"}
              aria-label={
                (key === "url" ? "URL del enlace " : "Nombre del enlace ") +
                (index + 1)
              }
              placeholder={key === "url" ? "https://…" : "Nombre"}
              maxLength={key === "url" ? 2048 : 40}
              value={link[key]}
              onChange={(e) =>
                update({
                  links: links.map((entry, i) =>
                    i === index ? { ...entry, [key]: e.target.value } : entry,
                  ),
                })
              }
            />
          ))}
          <button
            type="button"
            className="btn-danger"
            onClick={() =>
              update({ links: links.filter((_, i) => i !== index) })
            }
          >
            Quitar
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={links.length >= 5}
        className="btn-secondary"
        onClick={() => update({ links: [...links, { label: "", url: "" }] })}
      >
        Añadir enlace
      </button>
      <p className="label">Vista previa del pie de página</p>
      <StoreFooter preview footer={footer} name={name} logo={logo} />
    </fieldset>
  );
}
