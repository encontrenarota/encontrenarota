import { createFileRoute } from "@tanstack/react-router";
import { CATEGORIES, CITIES } from "@/lib/constants";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        const { publicClient } = await import("@/lib/public.functions");
        const { data } = await publicClient().from("businesses").select("slug,updated_at").eq("status", "publicado");
        const { data: subs } = await publicClient().from("subcategories").select("category,slug");
        const urls: string[] = ["/", "/estabelecimentos", "/mapa", "/planos", "/cadastrar", "/termos", "/privacidade"];
        for (const c of CATEGORIES) {
          urls.push(`/categoria/${c.slug}`);
          for (const s of (subs ?? []).filter((x) => x.category === c.slug)) urls.push(`/categoria/${c.slug}/${s.slug}`);
          for (const city of CITIES) urls.push(`/${city.slug}/${c.slug}`);
        }
        const body = [
          ...urls.map((u) => `<url><loc>${origin}${u}</loc></url>`),
          ...(data ?? []).map((b) => `<url><loc>${origin}/negocio/${b.slug}</loc><lastmod>${b.updated_at.slice(0, 10)}</lastmod></url>`),
        ].join("");
        return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, {
          headers: { "Content-Type": "application/xml" },
        });
      },
    },
  },
});
