import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { businessesQuery, subcategoriesQuery } from "@/lib/queries";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ListingView, parseListingSearch } from "@/components/ListingView";
import { getCategory } from "@/lib/constants";

export const Route = createFileRoute("/categoria_/$categoria/$sub")({
  validateSearch: parseListingSearch,
  loader: async ({ context, params }) => {
    const cat = getCategory(params.categoria);
    const subs = await context.queryClient.ensureQueryData(subcategoriesQuery);
    const sub = subs.find((s) => s.category === params.categoria && s.slug === params.sub);
    if (!cat || !sub) throw notFound();
    await context.queryClient.ensureQueryData(businessesQuery);
    return { name: sub.name };
  },
  head: ({ loaderData }) => {
    const t = loaderData ? `${loaderData.name} na Rota dos Milagres - Encontre na Rota` : "Serviços - Encontre na Rota";
    const d = loaderData ? `Encontre ${loaderData.name.toLowerCase()} de confiança em São Miguel dos Milagres, Passo de Camaragibe e Porto de Pedras.` : "Serviços na Rota dos Milagres.";
    return { meta: [{ title: t }, { name: "description", content: d }, { property: "og:title", content: t }, { property: "og:description", content: d }] };
  },
  component: Page,
});

function Page() {
  const { categoria, sub } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/categoria/$categoria/$sub" });
  const { data: subs } = useSuspenseQuery(subcategoriesQuery);
  const s = { pt: subs.find((x) => x.category === categoria && x.slug === sub)?.name ?? sub };
  return (
    <ListingView
      search={{ ...search, cat: categoria, sub }}
      locked={{ cat: true }}
      onChange={({ cat: _c, sub: _s, ...rest }) => navigate({ search: rest, replace: true })}
      title={s.pt}
      intro={categoria === "servicos" ? `Profissionais de ${s.pt.toLowerCase()} que atendem a Rota Ecológica dos Milagres. Peça orçamento direto pelo WhatsApp.` : `${s.pt} na Rota Ecológica dos Milagres. Fale direto pelo WhatsApp.`}
    />
  );
}
