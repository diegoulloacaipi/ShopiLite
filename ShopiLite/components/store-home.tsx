"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Search,
  ShoppingBag,
  PackageCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useCart, type CartProduct } from "./cart";
import { ProductImage } from "./common";
import { clp } from "@/lib/format";
type Product = CartProduct & {
  description: string;
  compareAtPrice: number | null;
};
export default function StoreHome({
  products,
  hero,
}: {
  products: Product[];
  hero: { title: string; subtitle: string; image: string };
}) {
  const [query, setQuery] = useState(""),
    [sort, setSort] = useState("default");
  const { add, ready } = useCart();
  const list = products.filter((p) =>
    (p.title + " " + p.description).toLowerCase().includes(query.toLowerCase()),
  );
  if (sort === "asc") list.sort((a, b) => a.price - b.price);
  if (sort === "desc") list.sort((a, b) => b.price - a.price);
  return (
    <main className="mx-auto max-w-7xl px-5 lg:px-10">
      <section className="relative my-7 flex min-h-[340px] overflow-hidden rounded-[28px] bg-[#dfece1] md:min-h-[390px]">
        <div className="relative z-10 flex w-full flex-col justify-center p-8 sm:p-12 md:w-[58%] lg:p-16">
          <h1 className="max-w-lg text-4xl font-bold leading-[1.05] tracking-tight text-[#17382e] sm:text-5xl lg:text-[56px]">
            {hero.title}
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-[#355449] sm:text-lg">
            {hero.subtitle}
          </p>
          <a
            href="#productos"
            className="btn-primary mt-7 self-start px-5 py-3"
          >
            Explorar productos <ArrowRight size={18} />
          </a>
        </div>
        <div className="hidden w-[42%] overflow-hidden md:block">
          {hero.image ? (
            <img
              alt="Banner de la tienda"
              src={hero.image}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="relative grid h-full place-items-center bg-[#c9ded1]">
              <div className="absolute h-[330px] w-[330px] rounded-full bg-[#e8f0e8]" />
              <ProductImage
                url={products[0]?.image}
                title={products[0]?.title || "Catálogo"}
                className="relative h-[85%] w-[85%] rounded-[32px] object-cover shadow-xl"
              />
            </div>
          )}
        </div>
      </section>
      <section className="grid grid-cols-1 gap-3 border-b pb-7 sm:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: "Pago seguro",
            text: "Pasarelas de pago habilitadas",
          },
          {
            icon: PackageCheck,
            title: "Stock actualizado",
            text: "Disponibilidad visible al comprar",
          },
          {
            icon: Truck,
            title: "Despacho",
            text: "Dirección de entrega en el checkout",
          },
        ].map((b) => (
          <div key={b.title} className="flex items-center gap-3 py-2">
            <b.icon size={25} className="shrink-0 text-pine" />
            <div>
              <p className="text-sm font-bold">{b.title}</p>
              <p className="text-xs text-slate-500">{b.text}</p>
            </div>
          </div>
        ))}
      </section>
      <section id="productos" className="scroll-mt-24 pt-9">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">
              Nuestros productos
            </h2>
            <p className="muted mt-1">
              {list.length} productos disponibles en catálogo
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <label className="relative min-w-[160px] flex-1 sm:w-64">
              <Search
                className="absolute left-3 top-3 text-slate-400"
                size={18}
              />
              <input
                className="field pl-10"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar productos…"
                aria-label="Buscar productos"
              />
            </label>
            <select
              className="field w-auto"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Ordenar productos"
            >
              <option value="default">Relevancia</option>
              <option value="asc">Menor precio</option>
              <option value="desc">Mayor precio</option>
            </select>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {list.map((p) => (
            <article
              key={p.id}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <Link
                href={"/producto/" + p.slug}
                className="relative block overflow-hidden"
              >
                <ProductImage
                  url={p.image}
                  title={p.title}
                  className="aspect-[1/1] w-full transition-transform duration-300 group-hover:scale-105"
                />
                {p.stock === 0 ? (
                  <span className="badge absolute left-3 top-3 bg-white text-slate-700">
                    Agotado
                  </span>
                ) : p.compareAtPrice && p.compareAtPrice > p.price ? (
                  <span className="badge absolute left-3 top-3 bg-pine text-white">
                    Oferta
                  </span>
                ) : null}
              </Link>
              <div className="p-3 sm:p-4">
                <Link
                  href={"/producto/" + p.slug}
                  className="block min-h-[44px] font-semibold leading-tight hover:text-pine"
                >
                  {p.title}
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-bold">{clp(p.price)}</span>
                  {p.compareAtPrice && p.compareAtPrice > p.price && (
                    <del className="text-xs text-slate-400">
                      {clp(p.compareAtPrice)}
                    </del>
                  )}
                </div>
                <button
                  disabled={!ready || p.stock === 0}
                  className="btn-primary mt-3 w-full px-2 text-xs sm:text-sm"
                  onClick={() => add(p)}
                >
                  <ShoppingBag size={16} />
                  {p.stock === 0 ? "Agotado" : "Agregar al carrito"}
                </button>
              </div>
            </article>
          ))}
        </div>
        {list.length === 0 && (
          <div className="card mt-6 p-10 text-center text-slate-500">
            No encontramos productos para tu búsqueda.
          </div>
        )}
      </section>
    </main>
  );
}
