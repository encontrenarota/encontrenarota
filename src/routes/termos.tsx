import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de Uso - Encontre na Rota" },
      { name: "description", content: "Termos de uso da plataforma Encontre na Rota." },
      { property: "og:title", content: "Termos de Uso - Encontre na Rota" },
      { property: "og:description", content: "Regras de uso do guia Encontre na Rota." },
    ],
  }),
  component: () => (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-10">
      <h1 className="text-3xl font-bold">Termos de Uso</h1>
      <p className="text-muted-foreground">Texto provisório — substitua pela versão revisada.</p>
      <p>O Encontre na Rota é um guia que divulga negócios da Rota Ecológica dos Milagres. As informações de cada estabelecimento são de responsabilidade do próprio comerciante.</p>
      <p>Ao cadastrar um negócio, você declara ter autorização para divulgá-lo e que os dados e fotos são verdadeiros. Cadastros podem ser revisados, reprovados ou removidos pela administração.</p>
      <p>Avaliações devem refletir experiências reais e respeitosas. Conteúdo ofensivo pode ser removido.</p>
    </article>
  ),
});
