"use client";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Point, Sector } from "@/lib/delivery";

export default function SectorMap({
  origin,
  sectors,
  selected,
  add,
  stops,
}: {
  origin: Point | null;
  sectors: Sector[];
  selected?: number;
  add?: (p: Point) => void;
  stops?: Array<Point & { color: string; label: string }>;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const lat = origin?.lat,
    lng = origin?.lng;
  useEffect(() => {
    const view = L.map(container.current!, {
      scrollWheelZoom: false,
      doubleClickZoom: false,
    }).setView([lat ?? -41.47, lng ?? -72.94], 12);
    map.current = view;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(view);
    if (lat != null && lng != null)
      L.circleMarker([lat, lng], { color: "green", interactive: false }).addTo(
        view,
      );
    const observer = new ResizeObserver(() => view.invalidateSize());
    observer.observe(container.current!);
    return () => {
      observer.disconnect();
      view.remove();
    };
  }, [lat, lng]);
  useEffect(() => {
    const view = map.current!;
    const layers = L.layerGroup().addTo(view);
    sectors.forEach(({ polygon, name }, i) => {
      if (!polygon.length) return;
      const active = i === selected;
      const shape = L.polygon(polygon, {
        color: active ? "#be123c" : "#2563eb",
        weight: active ? 3 : 1,
        fillOpacity: active ? 0.2 : 0.05,
        interactive: false,
      }).addTo(layers);
      if (active)
        polygon.forEach((p) =>
          L.circleMarker(p, {
            radius: 4,
            color: "#be123c",
            interactive: false,
          }).addTo(layers),
        );
      if (!stops && polygon.length >= 3) {
        const title = document.createElement("span");
        title.textContent = name;
        shape.bindTooltip(title, { permanent: true, direction: "center" });
      }
    });
    if (stops?.length) {
      stops.forEach(({ lat, lng, label, color }) => {
        const title = document.createElement("b");
        title.textContent = label;
        L.circleMarker([lat, lng], {
          radius: 9,
          color: "white",
          fillColor: color,
          fillOpacity: 1,
          weight: 2,
        })
          .bindTooltip(title)
          .addTo(layers);
      });
      view.fitBounds(L.latLngBounds(stops), { padding: [25, 25], maxZoom: 16 });
    }
    function click(e: L.LeafletMouseEvent) {
      const { lat, lng } = e.latlng.wrap();
      add?.({ lat, lng });
    }
    view.on("click", click);
    return () => {
      layers.remove();
      view.off("click", click);
    };
  }, [lat, lng, sectors, selected, add, stops]);
  return (
    <div
      className="relative z-0 h-96 rounded-xl no-print"
      ref={container}
      aria-label={add ? "Dibujar sectores" : "Entregas por sector"}
    />
  );
}
