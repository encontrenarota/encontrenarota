import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { businessesQuery } from "@/lib/queries";
import { ListingView, parseListingSearch } from "@/components/ListingView";
import { getCategory, getCity } from "@/lib/constants";

// Friendly URLs like /porto-de-pedras/bares-e-restaurantes
export const Route = createFileRoute("/$cidade/$categoria")({
  validateSearch: parseListingSearch,
  loader: async ({ context, params }) => {
    const city = getCity(params.cidade);
    const cat = getCategory(params.categoria);
    if (!city || !cat) throw notFound();
    await context.queryClient.ensureQueryData(businessesQuery);
    return { city: city.name, cat: cat.pt, citySlug: city.slug, categorySlug: cat.slug };
  },
  head: ({ loaderData }) => {
    const t = loaderData ? `${loaderData.cat} em ${loaderData.city} - Encontre na Rota` : "Encontre na Rota";
    const d = loaderData ? `Os melhores ${loaderData.cat.toLowerCase()} de ${loaderData.city}, Alagoas. Veja fotos, horários e fale pelo WhatsApp.` : "Guia da Rota dos Milagres.";
    return { meta: [{ title: t }, { name: "description", content: d }, { property: "og:title", content: t }, { property: "og:description", content: d }], links: loaderData ? [{ rel: "canonical", href: `/${loaderData.citySlug}/${loaderData.categorySlug}` }] : [] };
  },
  component: Page,
});

function Page() {
  const { cidade, categoria } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/$cidade/$categoria" });
  const city = getCity(cidade)!;
  const cat = getCategory(categoria)!;
  return (
    <ListingView
      search={{ ...search, cidade, cat: categoria }}
      locked={{ cat: true, cidade: true }}
      onChange={({ cat: _c, cidade: _ci, ...s }) => navigate({ search: s, replace: true })}
      title={`${cat.pt} em ${city.name}`}
      intro={`${cat.intro} Seleção de ${cat.pt.toLowerCase()} em ${city.name}.`}
    />
  );
}
