import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { SlidersHorizontal, SearchX } from "lucide-react";
import { businessesQuery, useSubs, findSub } from "@/lib/queries";
import { isOpenNow, searchMatches, normalize } from "@/lib/business";
import { CATEGORIES, CITIES, getCategory, servesCity } from "@/lib/constants";
import { BusinessCard } from "./BusinessCard";
import { CategoryIcon } from "./CategoryIcon";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";

export type ListingSearch = {
  q?: string; cidade?: string; cat?: string; sub?: string; preco?: string;
  aberto?: boolean; cartao?: boolean; wpp?: boolean; ordem?: "avaliados" | "recentes" | "az";
};

export function parseListingSearch(s: Record<string, unknown>): ListingSearch {
  const str = (v: unknown) => (typeof v === "string" && v ? v.slice(0, 100) : undefined);
  const bool = (v: unknown) => (v === true || v === "true" || v === "1" ? true : undefined);
  const ordem = str(s.ordem);
  return {
    q: str(s.q), cidade: str(s.cidade), cat: str(s.cat), sub: str(s.sub), preco: str(s.preco),
    aberto: bool(s.aberto), cartao: bool(s.cartao), wpp: bool(s.wpp),
    ordem: ordem === "recentes" || ordem === "az" || ordem === "avaliados" ? ordem : undefined,
  };
}

type Props = {
  search: ListingSearch;
  onChange: (next: ListingSearch) => void;
  title: string;
  intro?: string;
  locked?: { cat?: boolean; cidade?: boolean };
};

export function ListingView({ search, onChange, title, intro, locked }: Props) {
  const { data } = useSuspenseQuery(businessesQuery);
  const [qDraft, setQDraft] = useState(search.q ?? "");
  const subMap = useSubs();
  const set = (patch: Partial<ListingSearch>) => onChange({ ...search, ...patch });

  const results = useMemo(() => {
    const list = data.filter((b) => {
      const cat = getCategory(b.category);
      const sub = findSub(subMap, b.category, b.subcategory);
      if (!servesCity(b.city, search.cidade)) return false;
      if (search.cat && b.category !== search.cat) return false;
      if (search.sub && b.subcategory !== search.sub) return false;
      if (search.preco && b.price_range !== search.preco) return false;
      if (search.cartao && !b.payments.includes("cartao")) return false;
      if (search.wpp && !b.whatsapp) return false;
      if (search.aberto && isOpenNow(b.hours) !== true) return false;
      return searchMatches(b, search.q ?? "", { cat: cat?.pt, sub: sub?.pt });
    });
    const planRank = (p: string) => (p === "premium" ? 2 : p === "destaque" ? 1 : 0);
    const premiumFirst = (a: typeof list[number], b: typeof list[number]) =>
      planRank(b.plan) - planRank(a.plan);
    const ord = search.ordem ?? "avaliados";
    return list.sort((a, b) =>
      premiumFirst(a, b) ||
      (ord === "az" ? normalize(a.name).localeCompare(normalize(b.name))
        : ord === "recentes" ? b.created_at.localeCompare(a.created_at)
        : b.rating - a.rating || b.reviewCount - a.reviewCount));
  }, [data, search, subMap]);

  const subs = search.cat ? subMap[search.cat] : undefined;

  const Filters = (
    <div className="space-y-5">
      {!locked?.cidade && (
        <Field label="Região" id="f-cidade">
          <select id="f-cidade" value={search.cidade ?? ""} onChange={(e) => set({ cidade: e.target.value || undefined })} className="h-11 w-full rounded-xl border border-input bg-card px-3">
            <option value="">Todas as regiões</option>
            {CITIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </Field>
      )}
      {!locked?.cat && (
        <Field label="Categoria" id="f-cat">
          <select id="f-cat" value={search.cat ?? ""} onChange={(e) => set({ cat: e.target.value || undefined, sub: undefined })} className="h-11 w-full rounded-xl border border-input bg-card px-3">
            <option value="">Todas as categorias</option>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.pt}</option>)}
          </select>
        </Field>
      )}
      {subs && (
        <Field label="Subcategoria" id="f-sub">
          <select id="f-sub" value={search.sub ?? ""} onChange={(e) => set({ sub: e.target.value || undefined })} className="h-11 w-full rounded-xl border border-input bg-card px-3">
            <option value="">Todas</option>
            {subs.map((s) => <option key={s.slug} value={s.slug}>{s.pt}</option>)}
          </select>
        </Field>
      )}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Faixa de preço</legend>
        <div className="flex gap-2">
          {["$", "$$", "$$$"].map((p) => (
            <button key={p} type="button" aria-pressed={search.preco === p} onClick={() => set({ preco: search.preco === p ? undefined : p })}
              className={`h-11 flex-1 rounded-xl border text-sm font-semibold ${search.preco === p ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"}`}>R{p}</button>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-1">
        <legend className="mb-1 text-sm font-semibold">Opções</legend>
        {([["aberto", "Aberto agora"], ["cartao", "Aceita cartão"], ["wpp", "Tem WhatsApp"]] as const).map(([k, l]) => (
          <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={!!search[k]} onChange={(e) => set({ [k]: e.target.checked || undefined })} className="size-5 accent-[var(--brand-forest)]" />
            {l}
          </label>
        ))}
      </fieldset>
      <Button variant="outline" className="w-full" onClick={() => onChange({ q: search.q, ...(locked?.cat ? { cat: search.cat } : {}), ...(locked?.cidade ? { cidade: search.cidade } : {}) })}>Limpar filtros</Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      {intro && <p className="mt-2 max-w-3xl text-muted-foreground">{intro}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden rounded-2xl bg-card p-5 shadow-sm lg:block" aria-label="Filtros">{Filters}</aside>
        <div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:flex sm:items-center">
            <form className="flex min-w-0 flex-1 gap-2" role="search" onSubmit={(e) => { e.preventDefault(); set({ q: qDraft || undefined }); }}>
              <label htmlFor="lq" className="sr-only">Buscar</label>
              <input id="lq" value={qDraft} onChange={(e) => setQDraft(e.target.value)} placeholder="O que você procura?" className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3" />
              <Button type="submit" variant="accent">Buscar</Button>
            </form>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="lg:hidden" aria-label="Filtros"><SlidersHorizontal /> <span className="hidden sm:inline">Filtros</span></Button>
              </SheetTrigger>
              <SheetContent side="left" className="overflow-y-auto bg-background">
                <SheetHeader><SheetTitle>Filtros</SheetTitle></SheetHeader>
                <div className="p-4">{Filters}</div>
              </SheetContent>
            </Sheet>
            <label htmlFor="ordem" className="sr-only">Ordenar</label>
            <select id="ordem" value={search.ordem ?? "avaliados"} onChange={(e) => set({ ordem: e.target.value as ListingSearch["ordem"] })} className="col-span-2 h-11 rounded-xl border border-input bg-card px-3 text-sm">
              <option value="avaliados">Mais bem avaliados</option>
              <option value="recentes">Mais recentes</option>
              <option value="az">Ordem alfabética</option>
            </select>
          </div>
          <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">{results.length} {results.length === 1 ? "resultado" : "resultados"}</p>

          {results.length === 0 ? (
            <div className="mt-6 rounded-2xl bg-card p-8 text-center shadow-sm">
              <SearchX className="mx-auto size-12 text-muted-foreground" aria-hidden />
              <h2 className="mt-3 text-xl font-semibold">Nada encontrado por aqui</h2>
              <p className="mt-1 text-muted-foreground">Tente outros termos ou explore as categorias populares.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {CATEGORIES.slice(0, 6).map((c) => (
                  <Link key={c.slug} to="/categoria/$categoria" params={{ categoria: c.slug }} className="inline-flex h-11 items-center gap-2 rounded-full bg-muted pl-1 pr-4 text-sm font-medium hover:bg-secondary">
                    <CategoryIcon slug={c.slug} size="sm" />{c.pt}
                  </Link>
                ))}
              </div>
              <Button asChild variant="accent" className="mt-6"><Link to="/cadastrar">Cadastre seu negócio</Link></Button>
            </div>
          ) : (
            <ul className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((b) => <li key={b.id}><BusinessCard b={b} /></li>)}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">{label}</label>
      {children}
    </div>
  );
}
