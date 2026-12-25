import { ArrowUpRight, Clock3 } from "lucide-react";
import type { FooterSettings } from "@/lib/footer";
import { foreground } from "@/lib/theme";

export default function StoreFooter({
  footer,
  name,
  logo,
  preview = false,
}: {
  footer: FooterSettings;
  name: string;
  logo?: string | null;
  preview?: boolean;
}) {
  const { message, hours, note, background, showLogo, showAdmin, links } =
    footer;
  return (
    <footer
      style={{ backgroundColor: background, color: foreground(background) }}
      className={preview ? "overflow-hidden rounded-xl" : "mt-14"}
    >
      <div className="mx-auto max-w-7xl px-5 py-8 text-sm [overflow-wrap:anywhere] lg:px-10">
        <div className="flex flex-wrap justify-between gap-6">
          <div className="min-w-0 max-w-sm">
            <a
              href={preview ? undefined : "/"}
              className="inline-flex max-w-full items-center gap-3 text-lg font-bold"
            >
              {showLogo && logo && (
                <img
                  className="size-14 shrink-0 rounded-xl bg-white object-contain p-1"
                  src={logo}
                  alt=""
                />
              )}
              <span>{name}</span>
            </a>
            {message && (
              <p className="mt-3 whitespace-pre-line leading-relaxed">
                {message}
              </p>
            )}
          </div>
          {hours && (
            <div className="max-w-xs">
              <p className="flex items-center gap-2 font-bold">
                <Clock3 size={17} />
                Horario de atención
              </p>
              <p className="mt-2 whitespace-pre-line leading-relaxed">
                {hours}
              </p>
            </div>
          )}
          {links.length > 0 && (
            <nav
              aria-label="Enlaces del pie de página"
              className="flex max-w-xs flex-col items-start"
            >
              {links.map((link, i) => (
                <a
                  key={i}
                  className="flex min-h-11 max-w-full items-center gap-2 font-semibold hover:underline"
                  href={preview ? undefined : link.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {link.label}
                  <ArrowUpRight size={15} className="shrink-0" />
                </a>
              ))}
            </nav>
          )}
        </div>
        {(note || showAdmin) && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-current/20 pt-4 text-xs">
            {note && <span className="whitespace-pre-line">{note}</span>}
            {showAdmin && (
              <a
                className="inline-flex min-h-11 items-center hover:underline"
                href={preview ? undefined : "/admin/login"}
              >
                Administración
              </a>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
