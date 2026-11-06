import { createFileRoute } from "@tanstack/react-router";
import { sitePageQuery } from "@/lib/queries";
import { SitePage } from "@/components/SitePage";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de Privacidade - Encontre na Rota" },
      { name: "description", content: "Como o Encontre na Rota trata seus dados pessoais." },
      { property: "og:title", content: "Política de Privacidade - Encontre na Rota" },
      { property: "og:description", content: "Privacidade e proteção de dados no Encontre na Rota." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sitePageQuery("privacidade")),
  component: () => <SitePage slug="privacidade" fallbackTitle="Política de Privacidade" />,
});
