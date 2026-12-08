"use client";

import React, { useEffect, useRef } from "react";
import type LType from "leaflet";
import { formatINR } from "@/lib/utils";

export interface MapPinItem {
  id: string;
  slug?: string;
  title: string;
  area?: string;
  city?: string;
  latitude: number;
  longitude: number;
  monthlyPrice?: number;
}

interface LeafletMapProps {
  pins: MapPinItem[];
  center?: [number, number];
  zoom?: number;
  activeId?: string | null;
  heightClass?: string;
  pickerMode?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
}

export function LeafletMap({
  pins,
  center = [28.5355, 77.21],
  zoom = 11,
  activeId,
  heightClass = "h-[420px]",
  pickerMode = false,
  onPickLocation,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const layerGroupRef = useRef<LType.LayerGroup | null>(null);
  const [mapReady, setMapReady] = React.useState(false);

  useEffect(() => {
    let mounted = true;
    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (!mounted || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center,
        zoom,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
      setMapReady(true);

      if (pickerMode && onPickLocation) {
        map.on("click", (e: LType.LeafletMouseEvent) => {
          onPickLocation(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
        });
      }
    }
    init();

    return () => {
      mounted = false;
      setMapReady(false);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function syncPins() {
      if (!mapReady || !mapRef.current || !layerGroupRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !layerGroupRef.current || !mapRef.current) return;

      layerGroupRef.current.clearLayers();

      for (const pin of pins) {
        const isActive = activeId === pin.id;
        const markerHtml = `<div style="
          background:${isActive ? "#F28A1E" : "#123D2F"};
          color:#FBF6EA;
          border:2px solid #FFFFFF;
          border-radius:999px;
          padding:4px 9px;
          font-size:11px;
          font-weight:700;
          box-shadow:0 6px 14px rgba(0,0,0,0.28);
          white-space:nowrap;
          transform:scale(${isActive ? 1.12 : 1});
        ">${pin.monthlyPrice ? formatINR(pin.monthlyPrice) : "Pin"}</div>`;

        const icon = L.divIcon({
          html: markerHtml,
          className: "",
          iconSize: [72, 28],
          iconAnchor: [36, 14],
        });

        const marker = L.marker([pin.latitude, pin.longitude], { icon });
        const linkHtml = pin.slug
          ? `<a href="/listings/${pin.slug}" style="color:#F28A1E;font-weight:700;text-decoration:none;">Open space &rarr;</a>`
          : "";
        marker.bindPopup(
          `<div style="min-width:170px;font-family:sans-serif;">
            <strong style="color:#123D2F;display:block;margin-bottom:4px;">${pin.title}</strong>
            <span style="font-size:12px;color:#4B5563;display:block;margin-bottom:6px;">${pin.area || ""} ${pin.city || ""}</span>
            ${linkHtml}
          </div>`
        );
        marker.addTo(layerGroupRef.current);
      }

      if (pins.length === 1) {
        mapRef.current.setView([pins[0].latitude, pins[0].longitude], Math.max(zoom, 13));
      } else if (pins.length > 1 && !pickerMode) {
        const bounds = L.latLngBounds(pins.map((p) => [p.latitude, p.longitude] as [number, number]));
        mapRef.current.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
      }
    }
    syncPins();
    return () => {
      cancelled = true;
    };
  }, [mapReady, pins, activeId, zoom, pickerMode]);

  return (
    <div className={`relative w-full ${heightClass} rounded-[20px] overflow-hidden border border-[var(--glass-border)]`}>
      <div ref={containerRef} className="w-full h-full" />
      {pickerMode && (
        <div className="absolute bottom-3 left-3 z-[400] rounded-full bg-[#123D2F]/90 text-[#FBF6EA] text-xs px-3 py-1.5 backdrop-blur-md">
          Click anywhere on the map to place the space pin
        </div>
      )}
    </div>
  );
}
