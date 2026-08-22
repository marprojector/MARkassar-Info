"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  href?: string;
  kind: "wisata" | "kuliner" | "event";
};

type LeafletLib = typeof import("leaflet");

const MAKASSAR_CENTER = { lat: -5.14, lng: 119.41 };

function pinHtml(kind: MapMarker["kind"]) {
  const glyph = kind === "event" ? "✳" : kind === "kuliner" ? "🍽" : "📍";
  return `<span aria-hidden="true">${glyph}</span>`;
}

function addMarkers(L: LeafletLib, map: LeafletMap, markers: MapMarker[]) {
  map.eachLayer((layer) => {
    if (layer instanceof L.Marker) map.removeLayer(layer);
  });
  const bounds: [number, number][] = [];
  markers.forEach((m) => {
    const icon = L.divIcon({
      className: `mk-pin mk-pin--${m.kind}`,
      html: pinHtml(m.kind),
      iconSize: [30, 30],
      iconAnchor: [15, 28],
      popupAnchor: [0, -26],
    });
    const marker = L.marker([m.lat, m.lng], { icon }).addTo(map);
    const popup = m.href
      ? `<strong>${m.title}</strong><br/><a href="${m.href}">Lihat detail</a>`
      : `<strong>${m.title}</strong>`;
    marker.bindPopup(popup);
    bounds.push([m.lat, m.lng]);
  });
  if (bounds.length > 0) {
    map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
  }
}

export default function Map({
  markers,
  height = 440,
  zoom = 12,
}: {
  markers: MapMarker[];
  height?: number;
  zoom?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const LRef = useRef<LeafletLib | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod = await import("leaflet");
      const L = (mod as unknown as { default?: LeafletLib }).default ?? (mod as LeafletLib);
      if (cancelled || !containerRef.current || mapRef.current) return;
      const map = L.map(containerRef.current).setView([MAKASSAR_CENTER.lat, MAKASSAR_CENTER.lng], zoom);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);
      mapRef.current = map;
      LRef.current = L;
      addMarkers(L, map, markers);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      LRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom]);

  useEffect(() => {
    const map = mapRef.current;
    const L = LRef.current;
    if (!map || !L) return;
    addMarkers(L, map, markers);
  }, [markers]);

  return <div ref={containerRef} className="map-canvas" style={{ height }} aria-label="Peta lokasi" role="img" />;
}
