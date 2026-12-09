import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { businessesQuery } from "@/lib/queries";
import { ListingView, parseListingSearch } from "@/components/ListingView";
import { getCategory } from "@/lib/constants";

export const Route = createFileRoute("/categoria/$categoria")({
  validateSearch: parseListingSearch,
  loader: async ({ context, params }) => {
    const cat = getCategory(params.categoria);
    if (!cat) throw notFound();
    await context.queryClient.ensureQueryData(businessesQuery);
    return { name: cat.pt, intro: cat.intro, slug: cat.slug };
  },
  head: ({ loaderData }) => {
    const t = loaderData ? `${loaderData.name} na Rota dos Milagres - Encontre na Rota` : "Categoria - Encontre na Rota";
    const d = loaderData?.intro ?? "Categorias da Rota Ecológica dos Milagres.";
    return { meta: [{ title: t }, { name: "description", content: d }, { property: "og:title", content: t }, { property: "og:description", content: d }], links: loaderData ? [{ rel: "canonical", href: `/categoria/${loaderData.slug}` }] : [] };
  },
  component: Page,
});

function Page() {
  const { categoria } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/categoria/$categoria" });
  const cat = getCategory(categoria)!;
  return (
    <ListingView
      search={{ ...search, cat: categoria }}
      locked={{ cat: true }}
      onChange={({ cat: _c, ...s }) => navigate({ search: s, replace: true })}
      title={cat.pt}
      intro={cat.intro}
    />
  );
}
