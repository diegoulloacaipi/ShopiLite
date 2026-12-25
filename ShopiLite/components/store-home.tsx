"use client";
import OfferBadge from "./offer-badge";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  LayoutGrid,
  PawPrint,
  Dog,
  Cat,
  Bone,
  BedDouble,
  Utensils,
  Car,
  Sparkles,
  House,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Search,
  PackageCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import ProductGrid from "./product-grid";
import { type CartProduct } from "./cart";
import { ProductImage } from "./common";
import { clp } from "@/lib/format";
type Product = CartProduct & {
  slide: { headline: string; position: number } | null;
  category: string;
  description: string;
  compareAtPrice: number | null;
};
function categoryIcon(name: string) {
  if (!name) return LayoutGrid;
  if (name.includes("perro")) return Dog;
  if (name.includes("gato")) return Cat;
  if (name.includes("juguet")) return Bone;
  if (name.includes("descanso")) return BedDouble;
  if (name.includes("comed") || name.includes("alimento")) return Utensils;
  if (name.includes("paseo")) return Car;
  if (name.includes("higiene")) return Sparkles;
  if (name.includes("hogar")) return House;
  return PawPrint;
}
export default function StoreHome({
  products,
  animation,
}: {
  products: Product[];
  animation: AnimationSettings;
}) {
  const [category, setCategory] = useState("");
  const categories = Array.from(new Set(products.map((p) => p.category))).sort(
    (a, b) => a.localeCompare(b, "es"),
  );
  const active = categories.includes(category) ? category : "";
  const [query, setQuery] = useState(""),
    [sort, setSort] = useState("default");

  const featured = products
    .filter((p) => p.slide)
    .sort((a, b) => a.slide!.position - b.slide!.position);
  const list = products.filter(
    (p) =>
      (!active || p.category === active) &&
      (p.title + " " + p.description + " " + p.category)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (sort === "asc") list.sort((a, b) => a.price - b.price);
  if (sort === "desc") list.sort((a, b) => b.price - a.price);
  return (
    <div className="mx-auto max-w-7xl px-5 lg:px-10">
      {featured.length > 0 && <Slider items={featured} animation={animation} />}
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
      <section id="productos" className="pt-9">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">
              Nuestros productos
            </h2>
            <p className="muted mt-1">
              {list.length === 1 ? "1 producto" : list.length + " productos"} en
              catálogo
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
              <option value="default">Más vendidos</option>
              <option value="asc">Menor precio</option>
              <option value="desc">Mayor precio</option>
            </select>
          </div>
        </div>
        {categories.length > 0 && (
          <div
            role="group"
            aria-label="Filtrar por categoría"
            className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3"
          >
            {["", ...categories].map((name) => {
              const Icon = categoryIcon(name);
              return (
                <button
                  type="button"
                  key={name}
                  aria-pressed={name === active}
                  onClick={() => setCategory(name)}
                  className="category-filter flex min-h-14 min-w-0 items-center gap-2 rounded-2xl border bg-white px-3 py-2 text-left text-sm font-semibold shadow-sm transition-colors sm:max-w-xs sm:pr-5"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <span className="[overflow-wrap:anywhere]">
                    {name
                      ? name.charAt(0).toLocaleUpperCase("es") + name.slice(1)
                      : "Todas"}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <ProductGrid list={list} />
        {list.length === 0 && (
          <div className="card mt-6 p-10 text-center text-slate-500">
            No encontramos productos para tu búsqueda.{" "}
            <button
              className="mt-2 block mx-auto font-bold text-pine underline"
              onClick={() => {
                setCategory("");
                setQuery("");
              }}
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

type AnimationSettings = {
  sliderSeconds: number;
  transitionMs: number;
  transitionType: string;
};
function Slider({
  items,
  animation,
}: {
  items: Product[];
  animation: AnimationSettings;
}) {
  const { sliderSeconds, transitionMs, transitionType } = animation;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState(false);
  const count = items.length;
  const current = index % count;
  const product = items[current];
  const offer =
    product.compareAtPrice && product.compareAtPrice > product.price;
  const headline = product.slide?.headline;
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!playing || hover || count < 2) return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % count),
      sliderSeconds * 1000,
    );
    return () => clearInterval(timer);
  }, [playing, hover, count, sliderSeconds]);
  function step(delta: number) {
    setPlaying(false);
    setIndex((i) => (i + delta + count) % count);
  }
  return (
    <section
      id="destacados"
      aria-label="Destacados"
      aria-roledescription="carrusel"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}
      className="relative my-7 overflow-hidden rounded-[28px] "
    >
      <div
        key={product.id}
        style={{ animationDuration: transitionMs + "ms" }}
        data-transition={transitionType}
        className="grid md:min-h-[410px] md:grid-cols-2"
      >
        <div className="relative h-60 overflow-hidden md:order-last md:h-auto">
          <ProductImage
            url={product.image}
            title={product.title}
            className="absolute inset-0 h-full w-full"
          />
          {headline && (
            <div className="promo-ribbon">
              <span
                className={
                  headline.length > 35
                    ? "text-xs"
                    : headline.length > 18
                      ? "text-sm"
                      : "text-lg"
                }
              >
                {headline}
              </span>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col items-start justify-center gap-4 break-words p-6 pb-20 sm:px-12 md:pt-12">
          {product.offer ? (
            <OfferBadge offer={product.offer} />
          ) : (
            <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold uppercase tracking-widest">
              {offer ? "Oferta" : "Producto destacado"}
            </span>
          )}
          <h2 className="w-full text-3xl font-bold tracking-tight lg:text-5xl">
            {product.title}
          </h2>

          <p className="flex flex-wrap items-center gap-3 text-2xl font-bold">
            {clp(product.price)}
            {offer ? (
              <del className="text-base font-normal text-slate-600">
                {clp(product.compareAtPrice!)}
              </del>
            ) : null}
          </p>
          <Link
            onFocus={(e) => {
              if (e.target.matches(":focus-visible")) setPlaying(false);
            }}
            href={"/producto/" + product.slug}
            className="btn-primary"
          >
            Ver producto <ArrowRight size={18} />
          </Link>
        </div>
      </div>
      {count > 1 && (
        <div className="absolute bottom-5 left-6 flex items-center gap-3 sm:left-12 [&_button]:rounded-full [&_button]:bg-white [&_button]:p-2">
          <button aria-label="Anterior" onClick={() => step(-1)}>
            <ChevronLeft size={18} />
          </button>
          <span
            aria-live={playing ? "off" : "polite"}
            className="text-sm tabular-nums"
          >
            <span className="sr-only">{product.title}</span>
            {current + 1} / {count}
          </span>
          <button aria-label="Siguiente" onClick={() => step(1)}>
            <ChevronRight size={18} />
          </button>
          <button
            aria-label={playing ? "Pausar" : "Reproducir"}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
        </div>
      )}
    </section>
  );
}
