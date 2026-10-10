import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";
import { businessesQuery } from "@/lib/queries";
import { CATEGORIES } from "@/lib/constants";

const MapView = lazy(() => import("@/components/MapView"));

export const Route = createFileRoute("/mapa")({
  head: () => ({
    meta: [
      { title: "Mapa da Rota dos Milagres - Encontre na Rota" },
      { name: "description", content: "Veja no mapa pousadas, restaurantes, passeios e serviços da Rota Ecológica dos Milagres." },
      { property: "og:title", content: "Mapa - Encontre na Rota" },
      { property: "og:description", content: "Todos os negócios da rota no mapa." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(businessesQuery),
  component: Page,
});

function Page() {
  const { data } = useSuspenseQuery(businessesQuery);
  const [cat, setCat] = useState("");
  const items = data.filter((b) => b.lat != null && (!cat || b.category === cat));
  const fallback = <div className="h-[70vh] animate-pulse rounded-2xl bg-muted" />;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">Mapa</h1>
        <label className="text-sm">
          <span className="sr-only">Categoria</span>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="h-11 rounded-xl border border-input bg-card px-3">
            <option value="">Todas as categorias</option>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.pt}</option>)}
          </select>
        </label>
      </div>
      <ClientOnly fallback={fallback}>
        <Suspense fallback={fallback}><MapView items={items} /></Suspense>
      </ClientOnly>
      <p className="mt-2 text-sm text-muted-foreground">{items.length} negócios no mapa</p>
    </div>
  );
}
