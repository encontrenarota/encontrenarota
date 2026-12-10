import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Search, Store, Star, MapPin, MessageCircle, ClipboardList, BadgeCheck, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import hero from "@/assets/hero-rota.jpg";
import { businessesQuery } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { shuffle, type Business } from "@/lib/business";
import { CATEGORIES, CITIES } from "@/lib/constants";
import { CategoryIcon } from "@/components/CategoryIcon";
import { BusinessCard } from "@/components/BusinessCard";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Encontre na Rota — Pousadas, passeios e serviços na Rota dos Milagres" },
      { name: "description", content: "Guia local de São Miguel dos Milagres, Passo de Camaragibe e Porto de Pedras: pousadas, restaurantes, passeios, comércio e serviços." },
      { property: "og:title", content: "Encontre na Rota — Guia da Rota Ecológica dos Milagres" },
      { property: "og:description", content: "Descubra os melhores lugares na sua rota e fale direto pelo WhatsApp." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(businessesQuery),
  component: Home,
});

export function SearchBar({ initialQ = "", initialCity = "" }: { initialQ?: string; initialCity?: string }) {
  const { t } = useT();
  const navigate = useNavigate();
  const [q, setQ] = useState(initialQ);
  const [city, setCity] = useState(initialCity);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate({ to: "/estabelecimentos", search: { q: q || undefined, cidade: city || undefined } });
      }}
      className="grid gap-2 rounded-2xl bg-card p-2 shadow-lg sm:grid-cols-[1fr_auto_auto]"
    >
      <label className="sr-only" htmlFor="q">{t("searchPh")}</label>
      <div className="flex items-center gap-2 px-3">
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPh")} className="h-11 w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground" />
      </div>
      <label className="sr-only" htmlFor="regiao">Região</label>
      <select id="regiao" value={city} onChange={(e) => setCity(e.target.value)} className="h-11 rounded-xl border border-input bg-muted px-3 text-foreground">
        <option value="">{t("allRegions")}</option>
        {CITIES.filter((c) => c.slug !== "toda-a-rota").map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
      </select>
      <Button type="submit" variant="accent">{t("search")}</Button>
    </form>
  );
}


const DEMO_COMMERCIAL_BANNERS = [
  {
    id: "demo-inn", eyebrow: "EXEMPLO DE PUBLICIDADE", title: "Sua pousada em destaque na Rota",
    description: "Mostre sua hospedagem para quem está planejando viajar.",
    image: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1600&q=85",
    alt: "Piscina de uma pousada tropical cercada por palmeiras", href: "/planos",
  },
  {
    id: "demo-property", eyebrow: "EXEMPLO DE PUBLICIDADE", title: "Seu imóvel pode estar aqui",
    description: "Espaço para imobiliárias divulgarem imóveis à venda.",
    image: "https://images.unsplash.com/photo-1600595220890-5e3d5a3c1c7b?auto=format&fit=crop&w=1600&q=85",
    alt: "Casa contemporânea anunciada para venda", href: "/planos",
  },
  {
    id: "demo-rental", eyebrow: "EXEMPLO DE PUBLICIDADE", title: "Divulgue sua casa de temporada",
    description: "Apresente sua casa para quem busca descansar na região.",
    image: "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1600&q=85",
    alt: "Casa de temporada em meio à natureza", href: "/planos",
  },
];

function CommercialBannerCarousel() {
  const { data: liveBanners, isError } = useQuery({
    queryKey: ["public-commercial-banners"],
    queryFn: async () => {
      const dateParts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Maceio", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
      const part = (type: string) => dateParts.find((item) => item.type === type)?.value ?? "";
      const localToday = part("year") + "-" + part("month") + "-" + part("day");
      const { data, error } = await supabase.from("commercial_banners")
        .select("id,title,description,category,image_url,target_url,is_demo")
        .eq("status", "active").lte("starts_at", localToday).gte("expires_at", localToday);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
  const banners = useMemo(() => {
    const items = isError ? [] : (liveBanners ?? []).map((item) => ({
      id: item.id,
      eyebrow: item.is_demo ? "EXEMPLO DE PUBLICIDADE" : "PUBLICIDADE · " + (({ hospedagem: "HOTÉIS E POUSADAS", imoveis: "IMÓVEIS À VENDA", temporada: "CASAS DE TEMPORADA", outros: "OPORTUNIDADES" } as Record<string, string>)[item.category] ?? "OUTRAS OPORTUNIDADES"),
      title: item.title,
      description: item.description ?? "",
      image: item.image_url,
      alt: item.title,
      href: item.target_url,
    }));
    // Sem anúncios disponíveis (ou se a consulta falhar), mantém um único espaço comercial.
    if (items.length === 0) {
      items.push({
        id: "advertise-here",
        eyebrow: "ESPAÇO DISPONÍVEL",
        title: "Anuncie aqui",
        description: "Divulgue seu negócio para quem visita a Rota dos Milagres.",
        image: "",
        alt: "Anuncie aqui",
        href: "/planos",
      });
    }
    // Embaralha apenas os anúncios reais, uma vez por carregamento da página.
    if (items[0]?.id !== "advertise-here") {
      for (let index = items.length - 1; index > 0; index--) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [items[index], items[randomIndex]] = [items[randomIndex], items[index]];
      }
    }
    return items;
  }, [isError, liveBanners]);
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (banners.length < 2) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % banners.length), 5500);
    return () => window.clearInterval(timer);
  }, [banners.length]);
  useEffect(() => { setActive((current) => Math.min(current, Math.max(0, banners.length - 1))); }, [banners.length]);
  if (!banners.length) return null;
  const banner = banners[active];
  const move = (direction: number) => setActive((current) => (current + direction + banners.length) % banners.length);

  return (
    <section aria-label="Publicidade e oportunidades comerciais" className="mx-auto max-w-7xl px-4 pt-5 sm:pt-7">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-muted-foreground sm:text-base">Destaques comerciais</h2>
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Publicidade</span>
      </div>
      <div className="relative isolate h-[120px] overflow-hidden rounded-xl bg-primary shadow-sm sm:h-[150px] sm:rounded-2xl">
        {banner.image ? <img key={banner.image} src={banner.image} alt={banner.alt} className="absolute inset-0 -z-20 h-full w-full object-cover" loading="lazy" /> : <div className="absolute inset-0 -z-20 bg-gradient-to-r from-primary via-primary/90 to-secondary" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/45 via-black/20 to-transparent" />
        <a href={banner.href} aria-label={banner.title + ". Abrir anúncio."} className="absolute inset-0 z-0" />
        <div className="pointer-events-none relative z-10 flex h-full max-w-2xl flex-col justify-center px-4 py-3 text-white sm:px-7">
          <span className="text-[8px] font-bold tracking-[0.16em] text-white/80 sm:text-[10px]">{banner.eyebrow}</span>
          <h3 className="mt-1 max-w-[85%] text-sm font-bold leading-tight sm:text-xl">{banner.title}</h3>
          <p className="mt-1 max-w-[88%] text-[10px] leading-snug text-white/90 sm:text-sm">{banner.description}</p>
          <span className="mt-1.5 text-[10px] font-semibold text-white underline underline-offset-2 sm:text-xs">Saiba mais</span>
        </div>
        {banners.length > 1 && <div className="absolute bottom-2 right-2 z-20 flex items-center gap-1.5 sm:bottom-3 sm:right-4">
          <button type="button" aria-label="Banner anterior" onClick={() => move(-1)} className="grid size-7 place-items-center rounded-full bg-black/35 text-white backdrop-blur transition hover:bg-black/60 sm:size-8">
            <ChevronLeft className="size-4" />
          </button>
          <div className="flex items-center gap-1" aria-label={"Banner " + (active + 1) + " de " + banners.length}>
            {banners.map((item, index) => (
              <button key={item.id} type="button" aria-label={"Mostrar banner " + (index + 1)} aria-current={active === index ? "true" : undefined} onClick={() => setActive(index)} className={"h-1.5 rounded-full transition-all " + (active === index ? "w-5 bg-white" : "w-1.5 bg-white/60")} />
            ))}
          </div>
          <button type="button" aria-label="Próximo banner" onClick={() => move(1)} className="grid size-7 place-items-center rounded-full bg-black/35 text-white backdrop-blur transition hover:bg-black/60 sm:size-8">
            <ChevronRight className="size-4" />
          </button>
        </div>}
      </div>
      {isError && <p className="mt-1 text-right text-[10px] text-muted-foreground">Exemplos ilustrativos de demonstração.</p>}
    </section>
  );
}

function Home() {
  const { t, lang } = useT();
  const { data } = useSuspenseQuery(businessesQuery);
  const featured = useMemo(() => data.filter((b) => b.plan !== "gratuito"), [data]);
  const reviews = data.reduce((s, b) => s + b.reviewCount, 0);
  // ordem dos destaques muda a cada abertura da página; embaralha após a hidratação
  const [featuredOrder, setFeaturedOrder] = useState<Business[]>(featured);
  useEffect(() => { setFeaturedOrder([...shuffle(featured.filter((b) => b.plan === "premium")), ...shuffle(featured.filter((b) => b.plan !== "premium"))]); }, [featured]);

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <img src={hero} alt="Piscinas naturais e coqueiros em São Miguel dos Milagres" width={1600} height={912} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="bg-hero-overlay absolute inset-0 -z-10" />
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-primary-foreground sm:py-24">
          <h1 className="text-3xl font-bold leading-tight sm:text-5xl">Descubra os melhores lugares na sua rota</h1>
          <p className="mx-auto mt-3 max-w-xl text-base opacity-90 sm:text-lg">Pousadas, passeios, restaurantes e serviços da Rota Ecológica dos Milagres — fale direto com quem faz a região.</p>
          <div className="mt-8 text-left"><SearchBar /></div>
        </div>
      </section>

      <section className="bg-primary text-primary-foreground">
        <dl className="mx-auto grid max-w-4xl grid-cols-3 gap-2 px-4 py-5 text-center">
          {[
            { n: data.length, l: "negócios cadastrados", I: Store },
            { n: reviews, l: "avaliações", I: Star },
            { n: CITIES.filter((c) => c.slug !== "toda-a-rota").length, l: "regiões atendidas", I: MapPin },
          ].map(({ n, l, I }) => (
            <div key={l}>
              <dt className="sr-only">{l}</dt>
              <dd className="flex flex-col items-center gap-1">
                <span className="flex items-center gap-1.5 font-display text-2xl font-bold sm:text-3xl"><I className="size-5 text-sun" aria-hidden />{n}</span>
                <span className="text-xs opacity-85 sm:text-sm">{l}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <CommercialBannerCarousel />

      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">Explore por categoria</h2>
        <ul className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link to="/categoria/$categoria" params={{ categoria: c.slug }} className="flex h-full flex-col items-center gap-2 rounded-2xl bg-card p-3 text-center text-xs font-medium shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:text-sm">
                <CategoryIcon slug={c.slug} />
                {lang === "en" ? c.en : c.pt}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {featured.length > 0 && (
        <section className="bg-card py-12">
          <div className="mx-auto max-w-7xl px-4">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold sm:text-3xl">Em Destaque</h2>
              <Link to="/estabelecimentos" className="text-sm font-semibold text-primary hover:underline">Ver todos</Link>
            </div>
            {featuredOrder.some((b) => b.plan === "premium") && (
              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {featuredOrder.filter((b) => b.plan === "premium").map((b) => (
                  <BusinessCard key={b.id} b={b} />
                ))}
              </div>
            )}
            {featuredOrder.some((b) => b.plan !== "premium") && (
              <>
                <h3 className="mt-10 text-xl font-bold sm:text-2xl">Mais anúncios na Rota</h3>
                <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {featuredOrder.filter((b) => b.plan !== "premium").map((b) => (
                    <BusinessCard key={b.id} b={b} />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">Como funciona</h2>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {[
            { title: "Para quem busca", steps: [
              { I: Search, t: "Busque", d: "Encontre o que precisa por categoria, cidade ou nome." },
              { I: Star, t: "Compare", d: "Veja fotos, horários, preços e avaliações reais." },
              { I: MessageCircle, t: "Chame no WhatsApp", d: "Fale direto com o negócio, sem intermediários." },
            ] },
            { title: "Para o comerciante", steps: [
              { I: ClipboardList, t: "Cadastre", d: "Preencha nome, categoria, cidade, WhatsApp e uma foto." },
              { I: BadgeCheck, t: "Aprovação", d: "Revisamos seu cadastro e publicamos rapidinho." },
              { I: Sparkles, t: "Receba clientes", d: "Acompanhe visualizações e cliques no seu painel." },
            ] },
          ].map((g) => (
            <div key={g.title} className="rounded-2xl bg-card p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-primary">{g.title}</h3>
              <ol className="mt-4 space-y-4">
                {g.steps.map((s, i) => (
                  <li key={s.t} className="flex gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-secondary text-primary"><s.I className="size-5" aria-hidden /></span>
                    <div><p className="font-semibold">{i + 1}. {s.t}</p><p className="text-sm text-muted-foreground">{s.d}</p></div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section className="px-4">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 rounded-3xl bg-primary px-6 py-10 text-center text-primary-foreground sm:flex-row sm:text-left">
          <div className="flex-1">
            <h2 className="text-2xl font-bold">Tem um negócio?</h2>
            <p className="mt-1 opacity-90">Apareça para turistas e moradores da Rota dos Milagres. É grátis.</p>
          </div>
          <Button asChild variant="accent" size="lg"><Link to="/cadastrar">{t("registerBtn")}</Link></Button>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">Perguntas frequentes</h2>
        <Accordion type="single" collapsible className="mt-6 rounded-2xl bg-card px-4 shadow-sm">
          {[
            ["É gratuito?", "Sim. O plano Gratuito coloca seu negócio na lista e na busca, com até 3 fotos e botão de WhatsApp. Planos pagos com mais visibilidade chegam em breve."],
            ["Como cadastrar?", "Clique em \"Cadastrar meu negócio\", crie sua conta e preencha nome, categoria, cidade, WhatsApp e uma foto. O restante você completa depois no painel."],
            ["Como aparecer em destaque?", "Os planos Padrão e Destaque colocam seu negócio na vitrine da página inicial. Registre seu interesse na página de Planos."],
            ["Como editar meu negócio?", "Entre na sua conta e acesse \"Meu painel\". Lá você edita informações, fotos, horários e responde avaliações."],
          ].map(([q, a]) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="text-left text-base font-semibold">{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </>
  );
}
