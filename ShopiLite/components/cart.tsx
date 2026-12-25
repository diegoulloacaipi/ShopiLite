"use client";
import { Brand } from "@/components/brand";
import { createContext, useContext, useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  X,
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  Menu,
} from "lucide-react";
import { clp } from "@/lib/format";
import { ProductImage } from "./common";
export type CartProduct = {
  id: string;
  title: string;
  slug: string;
  price: number;
  stock: number;
  image?: string;
};
export type CartItem = CartProduct & { quantity: number };
type CartValue = {
  items: CartItem[];
  ready: boolean;
  add: (p: CartProduct, n?: number) => void;
  change: (id: string, n: number) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
};
const Context = createContext<CartValue | null>(null);
export function useCart() {
  const c = useContext(Context);
  if (!c) throw new Error("Cart Provider missing");
  return c;
}
const storageKey = "shopilite-cart-v1";
function validCart(d: unknown): d is CartItem[] {
  return (
    Array.isArray(d) &&
    d.length <= 100 &&
    d.every(
      (x) =>
        x &&
        typeof x.id === "string" &&
        typeof x.title === "string" &&
        typeof x.slug === "string" &&
        Number.isInteger(x.price) &&
        x.price > 0 &&
        Number.isInteger(x.stock) &&
        x.stock >= x.quantity &&
        Number.isInteger(x.quantity) &&
        x.quantity > 0,
    )
  );
}
export function CartProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>([]),
    [ready, setReady] = useState(false),
    [opened, setOpened] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (validCart(saved)) setItems(saved);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(storageKey, JSON.stringify(items));
      } catch {}
  }, [items, ready]);
  useEffect(() => {
    if (!opened) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerRef.current?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpened(false);
    };
    window.addEventListener("keydown", handler);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", handler);
    };
  }, [opened]);
  const add = (p: CartProduct, n = 1) => {
    if (!ready || p.stock < 1) return;
    setItems((prev) => {
      const old = prev.find((i) => i.id === p.id);
      return old
        ? prev.map((i) =>
            i.id === p.id
              ? { ...p, quantity: Math.min(p.stock, i.quantity + n) }
              : i,
          )
        : [...prev, { ...p, quantity: Math.min(n, p.stock) }];
    });
    setOpened(true);
  };
  const change = (id: string, n: number) =>
    setItems((prev) =>
      prev
        .map((i) =>
          i.id === id ? { ...i, quantity: Math.min(i.stock, n) } : i,
        )
        .filter((i) => i.quantity > 0),
    );
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  return (
    <Context.Provider
      value={{
        items,
        ready,
        add,
        change,
        clear: () => setItems([]),
        open: () => setOpened(true),
        close: () => setOpened(false),
      }}
    >
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-5 lg:px-10">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 text-xl font-bold tracking-tight"
          >
            <Brand />
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 sm:flex">
            <Link href="/">Inicio</Link>
            <Link href="/#productos">Productos</Link>
          </nav>
          <button
            className="relative flex items-center gap-2 rounded-xl p-2 text-sm font-semibold"
            aria-label={"Carrito: " + count + " productos"}
            onClick={() => setOpened(true)}
          >
            <ShoppingBag size={22} />
            <span className="hidden sm:inline">Carrito</span>
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-pine px-1 text-xs text-white">
              {count}
            </span>
          </button>
        </div>
      </header>
      {children}
      <footer className="mt-14 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-slate-500 lg:px-10">
          <Link href="/" className="flex items-center gap-2 font-bold text-ink">
            <Brand />
          </Link>
          <p>Precios en pesos chilenos (CLP).</p>
          <Link href="/admin/login" className="text-slate-600 hover:text-pine">
            Administración
          </Link>
        </div>
      </footer>
      {opened && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0d211b]/40"
          onClick={() => setOpened(false)}
        >
          <section
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Carrito"
            className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b p-5">
              <h2 className="text-xl font-bold">Tu carrito ({count})</h2>
              <button
                onClick={() => setOpened(false)}
                aria-label="Cerrar carrito"
              >
                <X />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-auto p-5">
              {!items.length ? (
                <div className="grid h-full place-content-center text-center">
                  <ShoppingBag size={48} className="mx-auto mb-4 text-pine" />
                  <h3 className="font-semibold">Tu carrito está vacío</h3>
                  <button
                    className="btn-primary mt-4"
                    onClick={() => setOpened(false)}
                  >
                    Seguir comprando
                  </button>
                </div>
              ) : (
                items.map((i) => (
                  <div key={i.id} className="flex gap-3 border-b pb-4">
                    <ProductImage
                      url={i.image}
                      title={i.title}
                      className="h-20 w-20 rounded-xl"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={"/producto/" + i.slug}
                        onClick={() => setOpened(false)}
                        className="font-semibold"
                      >
                        {i.title}
                      </Link>
                      <p className="muted mt-1">{clp(i.price)}</p>
                      <div className="mt-2 flex items-center gap-3">
                        <button
                          className="rounded-md border p-1"
                          aria-label="Restar unidad"
                          onClick={() => change(i.id, i.quantity - 1)}
                        >
                          <Minus size={15} />
                        </button>
                        <span className="text-sm">{i.quantity}</span>
                        <button
                          disabled={i.quantity >= i.stock}
                          className="rounded-md border p-1"
                          aria-label="Sumar unidad"
                          onClick={() => change(i.id, i.quantity + 1)}
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{clp(i.quantity * i.price)}</p>
                      <button
                        className="mt-3 text-slate-400 hover:text-red-600"
                        aria-label="Eliminar producto"
                        onClick={() => change(i.id, 0)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            {items.length > 0 && (
              <div className="space-y-3 border-t p-5">
                <div className="flex justify-between text-lg font-bold">
                  <span>Subtotal</span>
                  <span>{clp(total)}</span>
                </div>
                <Link
                  href="/checkout"
                  className="btn-primary w-full py-3"
                  onClick={() => setOpened(false)}
                >
                  Ir a pagar <ArrowRight size={18} />
                </Link>
                <button
                  className="btn-secondary w-full"
                  onClick={() => setOpened(false)}
                >
                  Seguir comprando
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </Context.Provider>
  );
}
