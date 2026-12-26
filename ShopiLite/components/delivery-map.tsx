"use client";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Point } from "@/lib/delivery";

export default function DeliveryMap({
  lat,
  lng,
  point,
  onChange,
  disabled,
}: Point & {
  point: Point | null;
  onChange: (point: Point | null) => void;
  disabled: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const view = L.map(container.current!, { scrollWheelZoom: false }).setView(
      [lat, lng],
      14,
    );
    map.current = view;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(view);
    L.circleMarker([lat, lng], {
      radius: 7,
      color: "white",
      fillColor: "#14532d",
      fillOpacity: 1,
    })
      .bindTooltip("Tienda")
      .addTo(view);
    const observer = new ResizeObserver(() => view.invalidateSize());
    observer.observe(container.current!);
    return () => {
      observer.disconnect();
      view.remove();
      map.current = null;
    };
  }, [lat, lng]);
  useEffect(() => {
    const view = map.current!;
    if (disabled || locating) return;
    function select(e: L.LeafletMouseEvent) {
      const p = e.latlng.wrap();
      setError("");
      onChange({ lat: p.lat, lng: p.lng });
    }
    view.on("click", select);
    return () => {
      view.off("click", select);
    };
  }, [disabled, locating, onChange, lat, lng]);
  useEffect(() => {
    if (!point) return;
    const marker = L.circleMarker(point, {
      radius: 9,
      color: "white",
      fillColor: "#dc2626",
      fillOpacity: 1,
    }).addTo(map.current!);
    return () => {
      marker.remove();
    };
  }, [point, lat, lng]);
  function locate() {
    const fail = () => {
      setLocating(false);
      setError("No pudimos obtener tu ubicación. Marca el destino en el mapa.");
    };
    if (!navigator.geolocation) return fail();
    onChange(null);
    setError("");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const p = { lat: coords.latitude, lng: coords.longitude };
        map.current?.setView(p, 17);
        onChange(p);
      },
      fail,
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }
  return (
    <div className="space-y-2">
      <p className="muted">
        Toca el mapa para marcar la entrega en rojo. La distancia se mide en
        línea recta desde la tienda (verde). Comprueba que el punto coincida con
        tu dirección.
      </p>
      <div
        ref={container}
        className="relative z-0 h-72 rounded-xl"
        aria-label="Mapa de entrega"
      />
      <button
        type="button"
        className="btn-secondary w-full"
        disabled={disabled || locating}
        onClick={locate}
      >
        {locating ? "Buscando ubicación…" : "Usar mi ubicación"}
      </button>
      <div aria-live="polite">
        {error ||
          (point && "Destino seleccionado. Toca otro punto para cambiarlo.")}
      </div>
    </div>
  );
}
