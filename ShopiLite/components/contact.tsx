import type { StoreSettings } from "@prisma/client";
import Image from "next/image";
import Watermark from "./watermark";
import { storefront } from "@/lib/storefront";
import { MapPin, Phone, Mail, Map } from "lucide-react";

export default function Contacto({
  settings,
}: {
  settings: StoreSettings | null;
}) {
  const { address, phone, email, mapUrl } = storefront(settings);
  const details = [
    { icon: MapPin, label: "Dirección", value: address },
    {
      icon: Phone,
      label: "Contacto",
      value: phone,
      href: "tel:" + phone.replace(/[^+0-9]/g, ""),
    },
    { icon: Mail, label: "Correo", value: email, href: "mailto:" + email },
    {
      icon: Map,
      label: "Ubicación",
      value: mapUrl ? "Abrir ubicación en el mapa" : "",
      href: mapUrl,
    },
  ].filter((item) => item.value);
  return (
    <section
      id="contacto"
      className="mx-auto mt-14 max-w-7xl border-t px-5 pt-12 lg:px-10"
    >
      <p className="font-semibold text-pine">{settings?.name || "ShopiLite"}</p>
      <h2 className="mb-8 mt-2 text-5xl font-bold tracking-tight">Contacto</h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="card relative min-w-0 overflow-hidden h-[clamp(260px,78vw,380px)] md:h-auto md:min-h-80">
          <Image
            src="/contacto-mascotas.png"
            alt=""
            fill
            sizes="(max-width: 767px) 100vw, (max-width: 1280px) 50vw, 590px"
            className="object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tl from-black/45 via-transparent" />
          <Watermark logo={settings?.logo} />
        </div>
        <div className="card grid min-w-0 grid-cols-1 content-center px-6 lg:px-10">
          <dl className="divide-y">
            {details.map(({ icon: Icon, label, value, href }) => (
              <div
                key={label}
                className="grid grid-cols-1 gap-2 py-6 lg:grid-cols-3"
              >
                <dt className="flex items-center gap-3 font-bold">
                  <Icon size={20} />
                  {label}
                </dt>
                <dd className="break-words lg:col-span-2">
                  {href ? (
                    <a
                      className="text-pine underline underline-offset-4"
                      href={href}
                    >
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {!details.length && (
            <p>Pronto publicaremos nuestros datos de contacto.</p>
          )}
        </div>
      </div>
    </section>
  );
}
