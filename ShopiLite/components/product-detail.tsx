"use client";
import OfferBadge from "./offer-badge";
import { useState } from "react";
import { ArrowLeft, Minus, Plus, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { clp } from "@/lib/format";
import { useCart, type CartProduct } from "./cart";
import { ProductImage } from "./common";
export default function ProductDetail({
  product: p,
  children,
}: {
  children?: React.ReactNode;
  product: CartProduct & {
    images: string[];
    description: string;
    compareAtPrice: number | null;
    sku: string | null;
  };
}) {
  const [index, setIndex] = useState(0),
    [quantity, setQuantity] = useState(1);
  const { add, ready, items } = useCart();
  const remaining = Math.max(
    0,
    p.stock - (items.find((i) => i.id === p.id)?.quantity || 0),
  );
  return (
    <main className="mx-auto max-w-7xl px-5 py-8 lg:px-10">
      <Link
        href="/#productos"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-pine"
      >
        <ArrowLeft size={17} /> Volver a productos
      </Link>
      <div className="grid gap-8 md:grid-cols-2 lg:gap-16">
        <div>
          <ProductImage
            url={p.images[index]}
            title={p.title}
            className="aspect-square w-full rounded-[24px]"
          />
          {p.images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {p.images.map((url, i) => (
                <button
                  aria-label={"Ver imagen " + (i + 1)}
                  aria-current={index === i}
                  key={i}
                  onClick={() => setIndex(i)}
                  className={`overflow-hidden rounded-xl border-2 ${index === i ? "border-pine" : "border-transparent"}`}
                >
                  <ProductImage
                    url={url}
                    title={p.title}
                    className="aspect-square w-full"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-col justify-center">
          <p
            className={
              p.stock
                ? "text-sm font-semibold text-pine"
                : "text-sm font-semibold text-red-700"
            }
          >
            {p.stock ? p.stock + " disponibles" : "Agotado"}
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
            {p.title}
          </h1>
          {p.sku && <p className="muted mt-3">SKU: {p.sku}</p>}
          <OfferBadge offer={p.offer} />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-3xl font-bold">{clp(p.price)}</span>
            {p.compareAtPrice && p.compareAtPrice > p.price && (
              <del className="text-lg text-slate-400">
                {clp(p.compareAtPrice)}
              </del>
            )}
          </div>
          <p className="mt-6 whitespace-pre-wrap leading-relaxed text-slate-600">
            {p.description}
          </p>
          <div className="mt-8">
            <label className="label">Cantidad</label>
            <div className="flex w-fit items-center gap-5 rounded-xl border bg-white p-2">
              <button
                disabled={quantity <= 1 || !remaining}
                onClick={() => setQuantity((q) => q - 1)}
                aria-label="Restar cantidad"
                className="p-2"
              >
                <Minus size={19} />
              </button>
              <span>{Math.min(quantity, Math.max(1, remaining))}</span>
              <button
                disabled={quantity >= remaining}
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Sumar cantidad"
                className="p-2"
              >
                <Plus size={19} />
              </button>
            </div>
          </div>
          <button
            disabled={!ready || remaining === 0}
            onClick={() => add(p, Math.min(quantity, remaining))}
            className="btn-primary mt-5 w-full py-4"
          >
            <ShoppingBag size={20} />
            {p.stock === 0
              ? "Agotado"
              : remaining === 0
                ? "Stock máximo en carrito"
                : "Agregar al carrito"}
          </button>
        </div>
      </div>
      {children}
    </main>
  );
}
