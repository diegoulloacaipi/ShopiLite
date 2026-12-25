import Watermark from "./watermark";
import Image from "next/image";
import { MessageCircle, PawPrint } from "lucide-react";
import { chileanMobile } from "@/lib/mobile";

export default function PetTaxi({
  phone,
  logo,
}: {
  phone: string;
  logo?: string | null;
}) {
  const mobile = chileanMobile(phone);
  if (!mobile) return null;
  const message =
    "¡Hola! Me gustaría coordinar una hora para Taxi Mascota. ¿Qué horarios tienen disponibles?";
  return (
    <section
      id="taxi-mascota"
      aria-labelledby="taxi-title"
      className="relative isolate mt-14 overflow-hidden bg-[#111e1c] text-white shadow-lg"
    >
      <div className="relative -z-10 h-64 sm:h-80 md:absolute md:inset-0 md:h-full">
        <Image
          src="/taxi-mascota.png"
          fill
          sizes="100vw"
          alt="Perro con arnés de seguridad en el asiento trasero de un auto"
          className="object-cover object-[78%_center] md:object-[64%_center]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111e1c] via-transparent md:bg-gradient-to-r md:from-black/80 md:via-black/45 md:to-transparent" />
        <Watermark logo={logo} />
      </div>
      <div className="mx-auto max-w-7xl px-5 pb-10 md:flex md:min-h-[clamp(420px,40vw,680px)] md:items-center md:py-14 lg:px-10">
        <div className="md:w-1/2">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-amber-300">
            <PawPrint size={20} />
            Traslado de mascotas
          </p>
          <h2
            id="taxi-title"
            className="mt-3 text-4xl font-black tracking-tight sm:text-6xl lg:text-7xl"
          >
            Taxi Mascota
          </h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-white/95">
            ¿Hora en el veterinario o visita a la peluquería? Cuéntanos dónde
            recoger a tu mascota y a qué hora necesita llegar.
          </p>
          <a
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-emerald-300 px-5 py-3 text-center text-sm font-bold text-emerald-950 shadow-lg transition hover:bg-emerald-200 sm:text-base"
            href={
              "https://wa.me/" +
              mobile.slice(1) +
              "?text=" +
              encodeURIComponent(message)
            }
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle className="shrink-0" size={21} />
            Coordinar hora por WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
