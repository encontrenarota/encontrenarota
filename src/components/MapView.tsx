import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { Business } from "@/lib/business";
import { mainPhoto } from "@/lib/business";
import { getCategory } from "@/lib/constants";

const TONE_COLORS: Record<number, string> = { 1: "#1F6B52", 2: "#E8734A", 3: "#C98F0F", 4: "#2F6FA3", 5: "#A0457A", 6: "#5B8A2E" };

export default function MapView({ items }: { items: Business[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;
      map = L.map(ref.current).setView([-9.24, -35.39], 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 18,
      }).addTo(map);
      const pts: [number, number][] = [];
      for (const b of items) {
        if (b.lat == null || b.lng == null) continue;
        const cat = getCategory(b.category);
        const color = TONE_COLORS[cat?.tone ?? 1];
        const icon = L.divIcon({
          className: "",
          html: `<span style="display:block;width:22px;height:22px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></span>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });
        const photo = mainPhoto(b);
        const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
        L.marker([b.lat, b.lng], { icon, title: b.name })
          .addTo(map)
          .bindPopup(
            `<div style="width:200px;font-family:Inter,sans-serif">${photo ? `<img src="${esc(photo)}" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px"/>` : ""}
            <p style="font-weight:600;margin:6px 0 2px">${esc(b.name)}</p><p style="margin:0 0 8px;color:#5B6B63;font-size:12px">${esc(cat?.pt ?? "")}</p>
            <a href="/negocio/${encodeURIComponent(b.slug)}" style="display:block;text-align:center;background:#E8734A;color:#fff;padding:10px;border-radius:10px;font-weight:600;text-decoration:none">Ver detalhes</a></div>`,
          );
        pts.push([b.lat, b.lng]);
      }
      if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40] });
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [items]);
  return <div ref={ref} className="h-[70vh] w-full rounded-2xl" role="region" aria-label="Mapa dos estabelecimentos" />;
}
