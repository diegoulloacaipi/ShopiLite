"use client";
import { uploadImage } from "./upload-image";
import { Discounts, ScheduleLabel } from "./discounts";
import type { Schedule } from "@/lib/pricing";
import { suggestedCategories } from "@/lib/categories";
import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Check,
  Upload,
  X,
  Package,
} from "lucide-react";
import { api, errorText, ProductImage } from "./common";
import { imageUrls, clp } from "@/lib/format";
type Product = Schedule & {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  sku: string | null;
  images: string;
  active: boolean;
};
type Draft = Omit<
  Product,
  | keyof Schedule
  | "id"
  | "images"
  | "price"
  | "compareAtPrice"
  | "stock"
  | "sku"
> & {
  price: string;
  compareAtPrice: string;
  stock: string;
  sku: string;
  images: string[];
};
const empty: Draft = {
  title: "",
  slug: "",
  category: "",
  description: "",
  price: "",
  compareAtPrice: "",
  stock: "0",
  sku: "",
  active: true,
  images: [],
};
const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export default function ProductsAdmin({ initial }: { initial: Product[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [products, setProducts] = useState(initial),
    [query, setQuery] = useState(""),
    [edit, setEdit] = useState<Product | null>(null),
    [show, setShow] = useState(false),
    [draft, setDraft] = useState<Draft>(empty),
    [url, setUrl] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!location.hash.startsWith("#stock-")) return;
    const field = document.getElementById(location.hash.slice(1));
    if (field instanceof HTMLInputElement) {
      field.scrollIntoView({ block: "center", inline: "center" });
      field.focus({ preventScroll: true });
      field.select();
    }
  }, []);
  const filtered = products.filter((p) =>
    (p.title + " " + p.category + " " + (p.sku || ""))
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  function open(p?: Product) {
    setEdit(p || null);
    setDraft(
      p
        ? {
            ...p,
            sku: p.sku || "",
            price: String(p.price),
            compareAtPrice:
              p.compareAtPrice === null ? "" : String(p.compareAtPrice),
            stock: String(p.stock),
            images: imageUrls(p.images),
          }
        : { ...empty, images: [] },
    );
    setError("");
    setUrl("");
    setShow(true);
  }
  async function reload() {
    setProducts(await api<Product[]>("/api/products"));
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      await api(
        edit ? "/api/products/" + edit.id : "/api/products",
        edit ? "PUT" : "POST",
        {
          ...draft,
          price: Number(draft.price),
          compareAtPrice: draft.compareAtPrice
            ? Number(draft.compareAtPrice)
            : null,
          stock: Number(draft.stock),
          sku: draft.sku || null,
        },
      );
      await reload();
      setShow(false);
      setNotice("Producto guardado.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function quick(
    p: Product,
    changes: { price?: number; stock?: number; active?: boolean },
  ) {
    setError("");
    try {
      const updated = await api<Product>(
        "/api/products/" + p.id,
        "PATCH",
        changes,
      );
      setProducts((prev) => prev.map((x) => (x.id === p.id ? updated : x)));
      setNotice("Producto actualizado.");
    } catch (e) {
      setError(errorText(e));
      throw e;
    }
  }
  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const r = await uploadImage(file, "product");
      setDraft((d) => ({ ...d, images: [...d.images, r.url] }));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Productos</h1>
          <p className="muted mt-1">Gestiona inventario, precios y catálogo.</p>
        </div>
        <button onClick={() => open()} className="btn-primary">
          <Plus size={18} /> Nuevo producto
        </button>
      </div>
      <Discounts
        items={products}
        visible={filtered}
        selected={selected}
        setSelected={setSelected}
        onSaved={async () => {
          await reload();
          setNotice("Descuentos actualizados.");
        }}
      />
      {notice && <div className="success">{notice}</div>}
      {error && !show && <div className="error">{error}</div>}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 p-4">
          <Search size={18} className="text-slate-400" />
          <input
            className="field max-w-sm"
            placeholder="Buscar por nombre, categoría o SKU"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className="ml-auto muted">{filtered.length} productos</span>
        </div>
        <div className="table-wrap">
          <table className="data-table mobile-rows">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Precio (CLP)</th>
                <th>Stock</th>
                <th>Activo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <ProductRow
                  key={p.id}
                  product={p}
                  selected={selected.includes(p.id)}
                  toggle={() =>
                    setSelected((prev) =>
                      prev.includes(p.id)
                        ? prev.filter((id) => id !== p.id)
                        : [...prev, p.id],
                    )
                  }
                  quick={quick}
                  onEdit={() => open(p)}
                  onDelete={async () => {
                    if (!confirm("¿Eliminar " + p.title + "?")) return;
                    try {
                      await api("/api/products/" + p.id, "DELETE");
                      await reload();
                      setNotice("Producto eliminado.");
                    } catch (e) {
                      setError(errorText(e));
                    }
                  }}
                />
              ))}
              {!filtered.length && (
                <tr>
                  <td colSpan={5} className="!py-12 text-center text-slate-500">
                    <Package className="mx-auto mb-3" /> No hay productos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {show && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onClick={() => {
            if (!busy) setShow(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Editar producto"
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-xl overflow-auto bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-5">
              <h2 className="text-xl font-bold">
                {edit ? "Editar producto" : "Crear producto"}
              </h2>
              <button
                aria-label="Cerrar"
                onClick={() => setShow(false)}
                disabled={busy}
              >
                <X />
              </button>
            </div>
            <form
              className="space-y-4 p-5"
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
            >
              {error && <div className="error">{error}</div>}
              <label className="block">
                <span className="label">Título</span>
                <input
                  required
                  className="field"
                  value={draft.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      title: e.target.value,
                      ...(!edit ? { slug: slugify(e.target.value) } : {}),
                    })
                  }
                />
              </label>
              <label className="block">
                <span className="label">Slug (URL)</span>
                <input
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  className="field"
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="label">Categoría (obligatoria)</span>
                <input
                  className="field"
                  list="categories"
                  required
                  pattern=".*\S.*"
                  title="Elige o escribe una categoría"
                  maxLength={80}
                  placeholder="Elige o escribe una categoría"
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({ ...draft, category: e.target.value })
                  }
                />
                <datalist id="categories">
                  {Array.from(
                    new Set([
                      ...suggestedCategories,
                      ...products.map((p) => p.category).filter(Boolean),
                    ]),
                  )
                    .sort()
                    .map((name) => (
                      <option key={name} value={name} />
                    ))}
                </datalist>
              </label>
              <label className="block">
                <span className="label">Descripción</span>
                <textarea
                  className="field"
                  rows={4}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft({ ...draft, description: e.target.value })
                  }
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ["price", "Precio (CLP)"],
                    ["compareAtPrice", "Precio anterior"],
                    ["stock", "Stock"],
                    ["sku", "SKU"],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field}>
                    <span className="label">{label}</span>
                    <input
                      className="field"
                      type={field === "sku" ? "text" : "number"}
                      min={field === "stock" ? 0 : 1}
                      step="1"
                      required={field === "price" || field === "stock"}
                      value={draft[field]}
                      onChange={(e) =>
                        setDraft({ ...draft, [field]: e.target.value })
                      }
                    />
                  </label>
                ))}
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="accent-pine"
                  checked={draft.active}
                  onChange={(e) =>
                    setDraft({ ...draft, active: e.target.checked })
                  }
                />{" "}
                Visible en la tienda
              </label>
              <div>
                <span className="label">Imágenes</span>
                <div className="grid grid-cols-3 gap-2">
                  {draft.images.map((src, i) => (
                    <div key={i} className="relative">
                      <ProductImage
                        url={src}
                        title="Imagen"
                        className="aspect-square w-full rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            images: d.images.filter((_, j) => i !== j),
                          }))
                        }
                        className="absolute right-1 top-1 rounded-full bg-white p-1"
                        aria-label="Quitar imagen"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    className="field"
                    placeholder="https://..."
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      if (url.trim() && draft.images.length < 12) {
                        setDraft({
                          ...draft,
                          images: [...draft.images, url.trim()],
                        });
                        setUrl("");
                      }
                    }}
                  >
                    Agregar
                  </button>
                </div>
                <label className="btn-secondary mt-2 cursor-pointer">
                  <Upload size={16} /> Subir imagen
                  <input
                    className="hidden"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={busy || draft.images.length >= 12}
                    onChange={(e) => {
                      if (e.target.files?.[0]) void upload(e.target.files[0]);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
                <p className="muted mt-2">
                  Hasta 5 MB por imagen. Se guarda en WebP.
                </p>
              </div>
              <button className="btn-primary w-full" disabled={busy}>
                {busy ? "Guardando…" : "Guardar producto"}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
function ProductRow({
  product: p,
  selected,
  toggle,
  quick,
  onEdit,
  onDelete,
}: {
  product: Product;
  selected: boolean;
  toggle: () => void;
  quick: (
    p: Product,
    c: { price?: number; stock?: number; active?: boolean },
  ) => Promise<void>;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [price, setPrice] = useState(String(p.price)),
    [stock, setStock] = useState(String(p.stock)),
    [saving, setSaving] = useState(false);
  useEffect(() => {
    setPrice(String(p.price));
    setStock(String(p.stock));
  }, [p.price, p.stock]);
  const changed = price !== String(p.price) || stock !== String(p.stock);
  return (
    <tr>
      <td>
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            className="size-5 shrink-0 cursor-pointer accent-pine"
            aria-label={"Seleccionar " + p.title}
            checked={selected}
            onChange={toggle}
          />
          <ProductImage
            url={imageUrls(p.images)[0]}
            title={p.title}
            className="h-12 w-12 rounded-lg"
          />
          <div>
            <p className="font-semibold">{p.title}</p>
            <ScheduleLabel item={p} />
            <p className="muted text-xs">
              {p.sku || p.slug}
              {p.category && " · " + p.category}
              {p.compareAtPrice ? " · Antes " + clp(p.compareAtPrice) : ""}
            </p>
          </div>
        </div>
      </td>
      <td data-label="Precio (CLP)">
        <input
          aria-label={"Precio " + p.title}
          className="field w-28"
          type="number"
          min="1"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </td>
      <td data-label="Stock">
        <input
          id={"stock-" + p.id}
          aria-label={"Stock " + p.title}
          className="field w-20 scroll-mt-32 target:ring-2 target:ring-emerald-500"
          type="number"
          min="0"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
        />
      </td>
      <td data-label="Activo">
        <button
          aria-label={p.active ? "Pausar producto" : "Activar producto"}
          role="switch"
          aria-checked={p.active}
          onClick={() => void quick(p, { active: !p.active }).catch(() => {})}
          className={`relative h-6 w-11 rounded-full ${p.active ? "bg-pine" : "bg-slate-300"}`}
        >
          <span
            className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${p.active ? "left-6" : "left-1"}`}
          />
        </button>
      </td>
      <td>
        <div className="flex gap-2">
          <button
            disabled={!changed || saving}
            title="Guardar edición rápida"
            className="btn-secondary p-2"
            onClick={async () => {
              setSaving(true);
              try {
                await quick(p, { price: Number(price), stock: Number(stock) });
              } catch {
              } finally {
                setSaving(false);
              }
            }}
          >
            <Check size={16} />
          </button>
          <button
            aria-label="Editar"
            className="btn-secondary p-2"
            onClick={onEdit}
          >
            <Pencil size={16} />
          </button>
          <button
            aria-label="Eliminar"
            className="btn-danger p-2"
            onClick={onDelete}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </td>
    </tr>
  );
}
