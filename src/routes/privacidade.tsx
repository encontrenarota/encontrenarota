import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de Privacidade - Encontre na Rota" },
      { name: "description", content: "Como o Encontre na Rota trata seus dados pessoais." },
      { property: "og:title", content: "Política de Privacidade - Encontre na Rota" },
      { property: "og:description", content: "Privacidade e proteção de dados no Encontre na Rota." },
    ],
  }),
  component: () => (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-10">
      <h1 className="text-3xl font-bold">Política de Privacidade</h1>
      <p className="text-muted-foreground">Texto provisório — substitua pela versão revisada (LGPD).</p>
      <p>Coletamos apenas os dados necessários: e-mail e nome da conta, dados dos negócios cadastrados e contagens anônimas de visualizações e cliques.</p>
      <p>Não vendemos seus dados. Você pode pedir a exclusão da sua conta a qualquer momento pelo WhatsApp de suporte.</p>
    </article>
  ),
});
