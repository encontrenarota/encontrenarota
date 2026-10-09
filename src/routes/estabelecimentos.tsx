import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { businessesQuery } from "@/lib/queries";
import { ListingView, parseListingSearch } from "@/components/ListingView";

export const Route = createFileRoute("/estabelecimentos")({
  validateSearch: parseListingSearch,
  head: () => ({
    meta: [
      { title: "Estabelecimentos na Rota dos Milagres - Encontre na Rota" },
      { name: "description", content: "Busque pousadas, restaurantes, passeios, comércio e serviços em São Miguel dos Milagres, Passo de Camaragibe e Porto de Pedras." },
      { property: "og:title", content: "Estabelecimentos - Encontre na Rota" },
      { property: "og:description", content: "Todos os negócios da Rota Ecológica dos Milagres em um só lugar." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(businessesQuery),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/estabelecimentos" });
  return <ListingView search={search} onChange={(s) => navigate({ search: s, replace: true })} title="Estabelecimentos" intro="Encontre o que você procura na Rota Ecológica dos Milagres." />;
}
