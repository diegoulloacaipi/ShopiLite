import type { Metadata } from "next";
import type { StoreSettings, Product } from "@prisma/client";
import { cache } from "react";
import { prisma } from "./prisma";
import { imageUrls } from "./format";
import { pricing } from "./pricing";
import { chileanMobile } from "./mobile";

export const getSettings = cache(() =>
  prisma.storeSettings.findUnique({ where: { id: "main" } }),
);
export const getProduct = cache((slug: string) =>
  prisma.product.findUnique({ where: { slug } }),
);

export function siteOrigin() {
  try {
    const url = new URL(process.env.APP_URL || "");
    if (["https:", "http:"].includes(url.protocol)) return url.origin;
  } catch {}
  return "http://localhost:3000";
}
export function canIndex() {
  const url = new URL(siteOrigin());
  return (
    process.env.NODE_ENV === "production" &&
    url.protocol === "https:" &&
    !/(^|\.)(localhost|local|test|invalid|example|app\.github\.dev|githubpreview\.dev)$/.test(
      url.hostname,
    ) &&
    !/^(?:\d+\.){3}\d+$|^\[/.test(url.hostname) &&
    url.hostname.includes(".")
  );
}
export const absolute = (path: string) => new URL(path, siteOrigin()).href;
function assets(paths: string[]) {
  return paths.flatMap((path) => {
    try {
      const url = new URL(path, siteOrigin());
      if (["http:", "https:"].includes(url.protocol)) return [url.href];
    } catch {}
    return [];
  });
}
function shorten(text: string) {
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > 160
    ? clean.slice(0, 157).replace(/\s+\S*$/, "") + "…"
    : clean;
}
function metadata(
  name: string,
  path: string,
  title: string,
  description: string,
  images: string[],
): Metadata {
  const url = absolute(path);
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: canIndex(), follow: canIndex() },
    openGraph: {
      title,
      description,
      url,
      siteName: name,
      locale: "es_CL",
      type: "website",
      images,
    },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title,
      description,
      images,
    },
  };
}
export function homeSeo(s: StoreSettings | null) {
  const name = s?.name || "ShopiLite";
  const city = s?.seoCity || "Puerto Montt";
  const taxi = !!chileanMobile(s?.taxiPhone || s?.phone || "");
  const title =
    s?.seoTitle ||
    [
      name,
      "Tienda de mascotas",
      ...(name.toLowerCase().includes(city.toLowerCase()) ? [] : [city]),
    ].join(" | ");
  const description =
    s?.seoDescription ||
    shorten(
      `Alimentos y accesorios para perros y gatos en ${city}. Explora el catálogo de ${name}${taxi ? " y coordina un traslado con Taxi Mascota" : ""}.`,
    );
  const images = assets([s?.heroImage || "/bienvenida-mascotas.png"]);
  const meta = metadata(name, "/", title, description, images);
  if (s?.googleVerification)
    meta.verification = { google: s.googleVerification };
  const schema = {
    "@context": "https://schema.org",
    "@type": s?.address ? "PetStore" : "OnlineStore",
    "@id": absolute("/#tienda"),
    name,
    url: absolute("/"),
    description,
    image: images,
    logo: s?.logo ? absolute(s.logo) : undefined,
    telephone: s?.phone || undefined,
    email: s?.email || undefined,
    address: s?.address
      ? {
          "@type": "PostalAddress",
          streetAddress: s.address,
          addressLocality: city,
          addressCountry: "CL",
        }
      : undefined,
    hasMap: s?.mapUrl || undefined,
  };
  return { meta, schema };
}
export function productSeo(p: Product, s: StoreSettings | null, day: string) {
  const name = s?.name || "ShopiLite";
  const city = s?.seoCity || "Puerto Montt";
  const path = "/producto/" + encodeURIComponent(p.slug);
  const description = shorten(
    p.description ||
      `${p.title} en ${name}, ${city}. Consulta el precio y la disponibilidad.`,
  );
  const images = assets(imageUrls(p.images));
  const { price, offer } = pricing(p, day);
  return {
    meta: metadata(name, path, p.title + " | " + name, description, images),
    schema: {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.title,
      description,
      category: p.category || undefined,
      image: images.length ? images : undefined,
      sku: p.sku || undefined,
      url: absolute(path),
      offers: {
        "@type": "Offer",
        url: absolute(path),
        priceCurrency: "CLP",
        price,
        priceValidUntil: offer?.end,
        availability:
          "https://schema.org/" + (p.stock > 0 ? "InStock" : "OutOfStock"),
        seller: { "@type": "Organization", name, url: absolute("/") },
      },
    },
  };
}
