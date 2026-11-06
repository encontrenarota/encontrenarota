import { createFileRoute } from "@tanstack/react-router";
import { sitePageQuery } from "@/lib/queries";
import { SitePage } from "@/components/SitePage";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de Uso - Encontre na Rota" },
      { name: "description", content: "Termos de uso da plataforma Encontre na Rota." },
      { property: "og:title", content: "Termos de Uso - Encontre na Rota" },
      { property: "og:description", content: "Regras de uso do guia Encontre na Rota." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sitePageQuery("termos")),
  component: () => <SitePage slug="termos" fallbackTitle="Termos de Uso" />,
});
