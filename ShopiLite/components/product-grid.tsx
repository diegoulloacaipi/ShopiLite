"use client";
import OfferBadge from "./offer-badge";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart, type CartProduct } from "./cart";
import { ProductImage } from "./common";
import { clp } from "@/lib/format";
export default function ProductGrid({
  list,
}: {
  list: (CartProduct & { compareAtPrice: number | null })[];
}) {
  const { add, ready } = useCart();
  return (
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
            ) : !p.offer && p.compareAtPrice && p.compareAtPrice > p.price ? (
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
            <OfferBadge offer={p.offer} />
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
  );
}
