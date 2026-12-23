import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Fragment, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { CATEGORIES, CITIES, getCategory, getCity } from "@/lib/constants";
import { useAuth } from "@/lib/auth";
import { AlertCircle, Building2, FileText, Image, KeyRound, Layers3, MessageSquare, Megaphone, PackagePlus, Pencil, Search, ShieldCheck, Users, X, BarChart3, Eye, MousePointerClick, TrendingUp, CheckSquare, Receipt, Menu } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChangePassword } from "@/components/ChangePassword";
import { AdminSubcategories, AdminPages } from "@/components/AdminContent";
import { AdminBranding } from "@/components/AdminBranding";
import { AdminBanners } from "@/components/AdminBanners";
import { AdminImport } from "@/components/AdminImport";
import { AdminBusinessActions } from "@/components/AdminBusinessActions";
import { Edit, Photos, type B } from "./painel";
import { privateBusinessPhotoUrls } from "@/lib/photos";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Administração - Encontre na Rota" }, { name: "description", content: "Administre os negócios e a identidade do Encontre na Rota." }, { property: "og:title", content: "Administração - Encontre na Rota" }, { property: "og:description", content: "Administração do guia Encontre na Rota." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

type AdminTab = "visao" | "negocios" | "denuncias" | "interessados" | "planos" | "cobrancas" | "usuarios" | "subcategorias" | "paginas" | "logomarcas" | "banners" | "importar" | "senha";
type AdminGroup = { title: string; items: { id: AdminTab; label: string; icon: typeof BarChart3; count: number | undefined }[] };

function Page() {
  const { isAdmin, loading } = useAuth();
  const [tab, setTab] = useState<AdminTab>("visao");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: stats } = useQuery({
    queryKey: ["me", "admin", "overview"],
    enabled: isAdmin,
    queryFn: async () => {
      const [all, published, pending, reports] = await Promise.all([
        supabase.from("businesses").select("id", { count: "exact", head: true }),
        supabase.from("businesses").select("id", { count: "exact", head: true }).eq("status", "publicado"),
        supabase.from("businesses").select("id", { count: "exact", head: true }).eq("status", "em_analise"),
        supabase.from("review_reports").select("id", { count: "exact", head: true }).eq("status", "aberta"),
      ]);
      return { all: all.count ?? 0, published: published.count ?? 0, pending: pending.count ?? 0, reports: reports.count ?? 0 };
    },
  });
  if (loading) return <p className="p-10 text-muted-foreground">Carregando...</p>;
  if (!isAdmin) return <div className="mx-auto max-w-md px-4 py-16 text-center"><h1 className="text-2xl font-bold">Acesso restrito</h1><p className="mt-2 text-muted-foreground">Esta área é só para administradores.</p></div>;
  const groups: AdminGroup[] = [
    { title: "Operação", items: [{ id: "visao", label: "Visão geral", icon: BarChart3, count: undefined }, { id: "negocios", label: "Negócios", icon: Building2, count: stats?.pending }, { id: "denuncias", label: "Denúncias", icon: AlertCircle, count: stats?.reports }, { id: "usuarios", label: "Usuários", icon: Users, count: undefined }] },
    { title: "Comercial", items: [{ id: "planos", label: "Planos e comercial", icon: TrendingUp, count: undefined }, { id: "cobrancas", label: "Cobranças", icon: Receipt, count: undefined }, { id: "interessados", label: "Interessados", icon: Users, count: undefined }] },
    { title: "Conteúdo do site", items: [{ id: "subcategorias", label: "Subcategorias", icon: Layers3, count: undefined }, { id: "paginas", label: "Termos e privacidade", icon: FileText, count: undefined }, { id: "logomarcas", label: "Logomarcas", icon: Image, count: undefined }, { id: "banners", label: "Banners comerciais", icon: Megaphone, count: undefined }] },
    { title: "Ferramentas", items: [{ id: "importar", label: "Importar CSV", icon: PackagePlus, count: undefined }, { id: "senha", label: "Segurança", icon: KeyRound, count: undefined }] },
  ];
  const activeLabel = groups.flatMap((g) => g.items).find((item) => item.id === tab)?.label ?? "Painel";
  const selectTab = (id: typeof tab) => { setTab(id); setMobileMenuOpen(false); };
  return (
    <div className="mx-auto max-w-[1600px] px-3 py-4 sm:px-5 sm:py-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="size-5" /></div>
          <div className="min-w-0"><p className="text-xs font-semibold tracking-wide text-primary">ENCONTRE NA ROTA</p><h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">Painel administrativo</h1></div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium text-muted-foreground sm:inline-flex"><ShieldCheck className="h-4 w-4 text-primary" /> Administrador</span>
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setMobileMenuOpen((v) => !v)}><Menu className="mr-2 size-4" />{mobileMenuOpen ? "Fechar menu" : "Menu"}</Button>
        </div>
      </header>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[245px_minmax(0,1fr)] xl:gap-6">
        <aside className={`${mobileMenuOpen ? "block" : "hidden"} lg:block`}>
          <nav aria-label="Navegação administrativa" className="space-y-4 rounded-2xl border bg-card p-3 shadow-sm lg:sticky lg:top-5">
            {groups.map((group) => <div key={group.title}>
              <h2 className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{group.title}</h2>
              <div className="space-y-1">{group.items.map((item) => { const active = tab === item.id; return <Button key={item.id} variant={active ? "secondary" : "ghost"} className={`h-10 w-full justify-start gap-3 rounded-xl px-3 ${active ? "font-semibold text-primary ring-1 ring-primary/15" : "text-muted-foreground"}`} onClick={() => selectTab(item.id)}><item.icon className="size-4 shrink-0" /><span className="flex-1 text-left">{item.label}</span>{item.count !== undefined && item.count > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{item.count}</span>}</Button>; })}</div>
            </div>)}
          </nav>
        </aside>
        <main className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b pb-3"><div><p className="text-xs font-medium uppercase tracking-wide text-primary">Administração</p><h2 className="text-xl font-semibold">{activeLabel}</h2></div>{tab === "negocios" && <span className="text-sm text-muted-foreground">{stats?.all ?? "—"} estabelecimentos no total</span>}</div>
          {tab === "visao" && <><section aria-label="Resumo do site" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[
            { label: "Estabelecimentos", value: stats?.all, icon: Building2, note: "Cadastrados no guia" },
            { label: "Publicados", value: stats?.published, icon: ShieldCheck, note: "Visíveis no site" },
            { label: "Em análise", value: stats?.pending, icon: AlertCircle, note: "Aguardando aprovação", attention: !!stats?.pending },
            { label: "Denúncias abertas", value: stats?.reports, icon: MessageSquare, note: "Avaliações sinalizadas", attention: !!stats?.reports },
          ].map((item) => <div key={item.label} className="rounded-2xl border bg-card p-4 shadow-sm"><div className="flex items-center justify-between gap-2"><span className="text-sm text-muted-foreground">{item.label}</span><item.icon className={`h-4 w-4 ${item.attention ? "text-amber-600" : "text-muted-foreground"}`} /></div><p className="mt-2 text-3xl font-bold tabular-nums">{item.value ?? "—"}</p><p className="mt-1 text-xs text-muted-foreground">{item.note}</p></div>)}</section><AdminOverview /></>}
          {tab === "negocios" && <Businesses />}{tab === "denuncias" && <Reports />}{tab === "interessados" && <Interests />}{tab === "planos" && <AdminPlans />}{tab === "cobrancas" && <AdminCharges />}{tab === "usuarios" && <AdminUsers />}{tab === "subcategorias" && <AdminSubcategories />}{tab === "paginas" && <AdminPages />}{tab === "logomarcas" && <AdminBranding />}{tab === "banners" && <AdminBanners />}{tab === "importar" && <AdminImport />}{tab === "senha" && <ChangePassword />}
        </main>
      </div>
    </div>
  );
}
const sel = "h-11 rounded-xl border border-input bg-card px-3 text-sm";

function AdminOverview() {
  const { data, isLoading } = useQuery({
    queryKey: ["me", "admin", "dashboard-details"],
    queryFn: async () => {
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const [businesses, events] = await Promise.all([
        supabase.from("businesses").select("id,name,city,category,status,created_at").order("created_at", { ascending: false }),
        supabase.from("business_events").select("kind,created_at").gte("created_at", since).limit(10000),
      ]);
      if (businesses.error) throw businesses.error;
      if (events.error) throw events.error;
      return { businesses: businesses.data ?? [], events: events.data ?? [] };
    },
  });
  const report = useMemo(() => {
    const businesses = data?.businesses ?? [];
    const events = data?.events ?? [];
    const days: { key: string; day: string; cadastros: number; visualizacoes: number; contatos: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(Date.now() - i * 864e5);
      const key = date.toISOString().slice(0, 10);
      days.push({ key, day: date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), cadastros: 0, visualizacoes: 0, contatos: 0 });
    }
    for (const b of businesses) { const row = days.find((d) => d.key === b.created_at.slice(0, 10)); if (row) row.cadastros++; }
    for (const event of events) { const row = days.find((d) => d.key === event.created_at.slice(0, 10)); if (!row) continue; if (event.kind === "view") row.visualizacoes++; if (["whatsapp", "phone", "website", "instagram"].includes(event.kind)) row.contatos++; }
    const countBy = (key: "city" | "category") => Object.entries(businesses.reduce<Record<string, number>>((acc, b) => { const value = b[key] || "Não informado"; acc[value] = (acc[value] ?? 0) + 1; return acc; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, total]) => ({ name, total }));
    return { days, cities: countBy("city"), categories: countBy("category"), views: events.filter((e) => e.kind === "view").length, contacts: events.filter((e) => ["whatsapp", "phone", "website", "instagram"].includes(e.kind)).length, recent: businesses.filter((b) => Date.now() - new Date(b.created_at).getTime() <= 30 * 864e5).length };
  }, [data]);
  if (isLoading) return <p className="text-muted-foreground">Carregando indicadores...</p>;
  const max = Math.max(1, ...report.cities.map((x) => x.total), ...report.categories.map((x) => x.total));
  const breakdowns: { title: string; rows: { name: string; total: number }[] }[] = [
    { title: "Estabelecimentos por cidade", rows: report.cities },
    { title: "Estabelecimentos por categoria", rows: report.categories },
  ];
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border bg-card p-4"><div className="flex items-center gap-2 text-sm text-muted-foreground"><TrendingUp className="h-4 w-4" /> Novos cadastros</div><p className="mt-2 text-3xl font-bold tabular-nums">{report.recent}</p><p className="text-xs text-muted-foreground">Últimos 30 dias</p></div>
      <div className="rounded-2xl border bg-card p-4"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Eye className="h-4 w-4" /> Visualizações</div><p className="mt-2 text-3xl font-bold tabular-nums">{report.views}</p><p className="text-xs text-muted-foreground">Últimos 30 dias</p></div>
      <div className="rounded-2xl border bg-card p-4"><div className="flex items-center gap-2 text-sm text-muted-foreground"><MousePointerClick className="h-4 w-4" /> Ações de contato</div><p className="mt-2 text-3xl font-bold tabular-nums">{report.contacts}</p><p className="text-xs text-muted-foreground">WhatsApp, telefone e links · 30 dias</p></div>
    </div>
    <div className="rounded-2xl border bg-card p-4"><h3 className="mb-3 font-semibold">Atividade nos últimos 30 dias</h3><div className="h-72"><ResponsiveContainer><BarChart data={report.days}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" fontSize={10} interval={4} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="cadastros" name="Cadastros" fill="var(--brand-forest)" radius={3} /><Bar dataKey="visualizacoes" name="Visualizações" fill="var(--brand-coral)" radius={3} /><Bar dataKey="contatos" name="Contatos" fill="var(--brand-sun)" radius={3} /></BarChart></ResponsiveContainer></div></div>
    <div className="grid gap-4 md:grid-cols-2">
      {breakdowns.map((group) => <div key={group.title} className="rounded-2xl border bg-card p-4"><h3 className="mb-3 font-semibold">{group.title}</h3><div className="space-y-3">{group.rows.length ? group.rows.map((item) => <div key={item.name}><div className="mb-1 flex justify-between gap-2 text-sm"><span className="truncate">{item.name}</span><strong className="tabular-nums">{item.total}</strong></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(item.total / max) * 100}%` }} /></div></div>) : <p className="text-sm text-muted-foreground">Sem dados disponíveis.</p>}</div></div>)}
    </div>
  </div>;
}



function Businesses() {
  const qc = useQueryClient();
  const [f, setF] = useState({ status: "", plan: "", city: "", cat: "" });
  const [report, setReport] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const { data = [], isLoading } = useQuery({
    queryKey: ["me", "admin", "businesses", f],
    queryFn: async () => {
      let q = supabase.from("businesses").select("id,slug,name,category,city,plan,status,verified,rejection_reason,is_sample,created_at").order("created_at", { ascending: false });
      if (f.status) q = q.eq("status", f.status);
      if (f.plan) q = q.eq("plan", f.plan);
      if (f.city) q = q.eq("city", f.city);
      if (f.cat) q = q.eq("category", f.cat);
      const { data } = await q;
      return data ?? [];
    },
  });
  const visibleData = data.filter((b) => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    if (!term) return true;
    return [b.name, b.slug, getCategory(b.category)?.pt, getCity(b.city)?.name].some((value) => value?.toLocaleLowerCase("pt-BR").includes(term));
  });
  const pendingVisible = visibleData.filter((b) => b.status === "em_analise");
  const approveSelected = async () => {
    const ids = selected.filter((id) => pendingVisible.some((b) => b.id === id));
    if (!ids.length) return toast.error("Selecione estabelecimentos em análise.");
    const { error } = await supabase.from("businesses").update({ status: "publicado", rejection_reason: null }).in("id", ids).eq("status", "em_analise");
    if (error) return toast.error("Não foi possível aprovar os selecionados.");
    toast.success(`${ids.length} estabelecimento(s) aprovado(s).`);
    setSelected([]);
    qc.invalidateQueries({ queryKey: ["me", "admin"] });
    qc.invalidateQueries({ queryKey: ["businesses"] });
  };
  const update = async (id: string, patch: Record<string, unknown>, msg: string) => {
    const { error } = await supabase.from("businesses").update(patch as never).eq("id", id);
    if (error) return toast.error("Falha na ação.");
    toast.success(msg);
    qc.invalidateQueries({ queryKey: ["me", "admin"] });
    qc.invalidateQueries({ queryKey: ["businesses"] });
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-3 sm:flex-row">
        <div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input aria-label="Buscar estabelecimento" placeholder="Buscar por nome, endereço ou categoria..." className="h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="flex flex-wrap gap-2">
        <select aria-label="Status" className={sel} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
          <option value="">Todos os status</option><option value="em_analise">Em análise</option><option value="publicado">Publicado</option><option value="reprovado">Reprovado</option>
        </select>
        <select aria-label="Plano" className={sel} value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value })}>
          <option value="">Todos os planos</option><option value="gratuito">Gratuito</option><option value="destaque">Padrão</option><option value="premium">Destaque</option>
        </select>
        <select aria-label="Cidade" className={sel} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })}>
          <option value="">Todas as cidades</option>{CITIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <select aria-label="Categoria" className={sel} value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>
          <option value="">Todas as categorias</option>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.pt}</option>)}
        </select>
        </div>
      </div>
      {!isLoading && <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-muted-foreground">Mostrando {visibleData.length} de {data.length} estabelecimento(s).</p><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setSelected(pendingVisible.map((b) => b.id))} disabled={!pendingVisible.length}>Selecionar pendentes ({pendingVisible.length})</Button><Button size="sm" variant="accent" onClick={approveSelected} disabled={!selected.length}><CheckSquare className="mr-1 h-4 w-4" /> Aprovar selecionados ({selected.length})</Button><Button size="sm" variant="ghost" onClick={() => setSelected([])} disabled={!selected.length}>Limpar</Button></div></div>}
      {isLoading ? <p className="text-muted-foreground">Carregando...</p> : visibleData.length === 0 ? <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground">Nenhum negócio encontrado com esses filtros.</p> : (
        <ul className="space-y-3">
          {visibleData.map((b) => (
            <li key={b.id} className="rounded-2xl bg-card p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3"><input type="checkbox" aria-label={`Selecionar ${b.name} para aprovação em lote`} className="mt-1 h-4 w-4 accent-primary" checked={selected.includes(b.id)} disabled={b.status !== "em_analise"} onChange={(e) => setSelected((prev) => e.target.checked ? [...prev, b.id] : prev.filter((id) => id !== b.id))} /><div className="min-w-0">
                  <p className="font-semibold">{b.name} {b.is_sample && <span className="text-xs text-muted-foreground">(exemplo)</span>}</p>
                  <p className="text-sm text-muted-foreground">{getCategory(b.category)?.pt} · {getCity(b.city)?.name} · {b.status} {b.verified && "· verificado"}</p>
                  {b.rejection_reason && <p className="text-sm text-destructive">Motivo: {b.rejection_reason}</p>}
                </div></div>
                <select aria-label="Alterar plano" className={sel} value={b.plan} onChange={(e) => update(b.id, { plan: e.target.value }, "Plano alterado.")}>
                  <option value="gratuito">Gratuito</option><option value="destaque">Padrão</option><option value="premium">Destaque</option>
                </select>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {b.status !== "publicado" && <Button size="sm" variant="accent" onClick={() => update(b.id, { status: "publicado", rejection_reason: null }, "Aprovado e publicado.")}>Aprovar</Button>}
                <Button size="sm" variant="outline" onClick={() => { const r = prompt("Motivo da reprovação (será exibido ao comerciante):"); if (r?.trim()) update(b.id, { status: "reprovado", rejection_reason: r.trim() }, "Reprovado."); }}>Reprovar</Button>
                <Button size="sm" variant="outline" onClick={() => update(b.id, { verified: !b.verified }, b.verified ? "Selo removido." : "Marcado como verificado.")}>{b.verified ? "Remover verificado" : "Marcar verificado"}</Button>
                <Button size="sm" variant="accent" onClick={() => setEditing(editing === b.id ? null : b.id)}>{editing === b.id ? <><X /> Fechar edição</> : <><Pencil /> Editar</>}</Button>
                <Button size="sm" variant="outline" onClick={async () => {
                  const email = prompt("E-mail da conta do novo responsável (a pessoa precisa já ter criado conta no site):");
                  if (!email?.trim()) return;
                  const { data: r, error } = await supabase.rpc("admin_transfer_business", { _business_id: b.id, _email: email.trim() });
                  if (error) return toast.error("Falha ao repassar.");
                  if (r === "not_found") return toast.error("Nenhuma conta encontrada com esse e-mail.");
                  toast.success("Estabelecimento repassado. Ele já aparece no painel do usuário.");
                  qc.invalidateQueries({ queryKey: ["me", "admin"] });
                }}>Repassar para usuário</Button>
                <Button size="sm" variant="ghost" onClick={() => setReport(report === b.id ? null : b.id)}>Relatório</Button>
                {b.status === "publicado" && <Button size="sm" variant="ghost" asChild><Link to="/negocio/$slug" params={{ slug: b.slug }}>Ver página</Link></Button>}
                <AdminBusinessActions business={b} />
              </div>
              {report === b.id && <AdminReport id={b.id} />}
              {editing === b.id && <AdminEditor id={b.id} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AdminEditor({ id }: { id: string }) {
  const { user } = useAuth();
  const [tab, setTab] = useState<"dados" | "fotos">("dados");
  const { data, isLoading } = useQuery({
    queryKey: ["me", "admin", "edit", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("businesses").select("*, photos:business_photos(*)").eq("id", id).single();
      if (error) throw error;
      const [business] = await privateBusinessPhotoUrls([data]);
      return business as unknown as B;
    },
  });
  if (isLoading || !data || !user) return <p className="mt-3 text-sm text-muted-foreground">Carregando...</p>;
  return (
    <div className="mt-4 space-y-4 rounded-2xl border bg-background p-4">
      <div className="flex gap-2">
        <Button size="sm" variant={tab === "dados" ? "default" : "outline"} onClick={() => setTab("dados")}>Dados</Button>
        <Button size="sm" variant={tab === "fotos" ? "default" : "outline"} onClick={() => setTab("fotos")}>Fotos</Button>
      </div>
      {tab === "dados" ? <Edit b={data} /> : <Photos b={data} userId={user.id} />}
    </div>
  );
}

function AdminReport({ id }: { id: string }) {
  const { data = [] } = useQuery({
    queryKey: ["me", "admin", "events", id],
    queryFn: async () => (await supabase.from("business_events").select("kind").eq("business_id", id).gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).limit(10000)).data ?? [],
  });
  const c = (k: string) => data.filter((e) => e.kind === k).length;
  return <p className="mt-3 rounded-xl bg-muted p-3 text-sm">Últimos 30 dias: {c("view")} visualizações · {c("whatsapp")} WhatsApp · {c("phone")} telefone · {c("website")} site · {c("instagram")} Instagram</p>;
}

function Reports() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["me", "admin", "reports"],
    queryFn: async () => (await supabase.from("review_reports").select("*, review:reviews(id,author_name,rating,comment), business:businesses(name)").eq("status", "aberta").order("created_at", { ascending: false })).data ?? [],
  });
  const resolve = async (id: string, deleteReviewId?: string) => {
    if (deleteReviewId) await supabase.from("reviews").delete().eq("id", deleteReviewId);
    else await supabase.from("review_reports").update({ status: "resolvida" }).eq("id", id);
    toast.success(deleteReviewId ? "Avaliação removida." : "Denúncia arquivada.");
    qc.invalidateQueries({ queryKey: ["me", "admin", "reports"] });
  };
  if (!data.length) return <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground">Nenhuma denúncia aberta.</p>;
  return (
    <ul className="space-y-3">
      {data.map((r) => (
        <li key={r.id} className="rounded-2xl bg-card p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">{r.business?.name}</p>
          <p className="font-semibold">{r.review?.author_name} · {"★".repeat(r.review?.rating ?? 0)}</p>
          <p>{r.review?.comment}</p>
          <p className="mt-2 text-sm"><strong>Motivo:</strong> {r.reason}</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="destructive" onClick={() => resolve(r.id, r.review?.id)}>Remover avaliação</Button>
            <Button size="sm" variant="outline" onClick={() => resolve(r.id)}>Manter e arquivar</Button>
          </div>
        </li>
      ))}
    </ul>
  );
}


// Migration 0007 is optional in deployed databases; keep its types local while
// preserving the existing client, session, and missing-table fallback.
type PlanSubscription = {
  id: string;
  business_id: string;
  plan: string;
  amount: number | null;
  whatsapp: string | null;
  paid_at: string;
  expires_at: string;
  created_at: string;
  charge_sent_at: string | null;
};
type CommercialDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & {
      business_plan_subscriptions: {
        Row: PlanSubscription;
        Insert: Pick<PlanSubscription, "business_id" | "plan" | "expires_at"> & Partial<Omit<PlanSubscription, "business_id" | "plan" | "expires_at">>;
        Update: Partial<PlanSubscription>;
        Relationships: [];
      };
    };
  };
};

function AdminPlans() {
  const commercialClient = supabase as unknown as SupabaseClient<CommercialDatabase>;
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [plan, setPlan] = useState("personalizado");
  const [amount, setAmount] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [paidAt, setPaidAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["me", "admin", "commercial"],
    queryFn: async () => {
      // A listagem de anúncios é a fonte principal e não depende da tabela de pagamentos.
      const allBusinesses: any[] = [];
      const pageSize = 1000;
      for (let from = 0; ; from += pageSize) {
        const { data: page, error } = await supabase
          .from("businesses")
          .select("id,name,plan,status,whatsapp,city,created_at")
          .order("name")
          .range(from, from + pageSize - 1);
        if (error) throw error;
        allBusinesses.push(...(page ?? []));
        if (!page || page.length < pageSize) break;
      }
      // Se as tabelas comerciais ainda não existirem, não esconda os anúncios.
      const [leadsResult, subscriptionsResult] = await Promise.all([
        supabase.from("plan_interests").select("*").order("created_at", { ascending: false }),
        commercialClient.from("business_plan_subscriptions").select("*").order("created_at", { ascending: false }),
      ]);
      return {
        businesses: allBusinesses,
        leads: leadsResult.error ? [] : leadsResult.data ?? [],
        subscriptions: subscriptionsResult.error ? [] : subscriptionsResult.data ?? [],
      };
    },
  });
  const businesses = data?.businesses ?? [];
  const leads = data?.leads ?? [];
  const subscriptions = data?.subscriptions ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const selectedBusiness = businesses.find((b) => b.id === selectedId);
  const selectedSubscription = subscriptions.find((s: any) => s.business_id === selectedId);
  const hiddenPlanNames = ["tgatas", "tgat", "ouro", "prata", "bronze", "basico"];
  const isHiddenPlan = (value?: string | null) => hiddenPlanNames.includes((value || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").trim().toLowerCase());
  const visiblePlanName = (value?: string | null) => !value || isHiddenPlan(value) ? "Plano personalizado" : value;
  const planOptions = Array.from(new Set(["personalizado", "gratuito", "destaque", "premium", ...businesses.map((b) => b.plan).filter((p) => p && !isHiddenPlan(p))]));
  const filteredBusinesses = businesses.filter((b) => (b.name + " " + b.city + " " + b.plan).toLowerCase().includes(search.toLowerCase()));
  const openWhatsApp = (phone: string, message: string) => {
    const number = (phone || "").replace(/\D/g, "");
    if (!number) return toast.error("Cadastre o WhatsApp do responsável para abrir a conversa.");
    window.open("https://wa.me/" + (number.startsWith("55") ? number : "55" + number) + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  };
  const selectBusiness = (b: any) => {
    const sub = subscriptions.find((s: any) => s.business_id === b.id);
    setSelectedId(b.id);
    setPlan(sub?.plan && !isHiddenPlan(sub.plan) ? sub.plan : b.plan && !isHiddenPlan(b.plan) ? b.plan : "personalizado");
    setAmount(sub?.amount == null ? "" : String(sub.amount).replace(".", ","));
    setWhatsapp(sub?.whatsapp || b.whatsapp || "");
    setPaidAt(sub?.paid_at ? new Date(sub.paid_at).toISOString().slice(0, 10) : "");
    setExpiresAt(sub?.expires_at || "");
  };
  const saveDetails = async () => {
    if (!selectedBusiness || !selectedSubscription) return toast.error("Este anúncio ainda não tem um pagamento registrado. Use “Confirmar novo Pix e renovar” somente depois de receber.");
    if (!expiresAt || !paidAt) return toast.error("Informe a data do pagamento e o vencimento.");
    setSaving(true);
    const payload = { plan, amount: amount ? Number(amount.replace(",", ".")) : null, whatsapp: whatsapp.trim() || null, paid_at: new Date(paidAt + "T12:00:00").toISOString(), expires_at: expiresAt };
    const result = await commercialClient.from("business_plan_subscriptions").update(payload).eq("id", selectedSubscription.id);
    if (result.error) { setSaving(false); return toast.error("Não foi possível salvar. Verifique se a migração 0007 foi aplicada."); }
    const { error: businessError } = await supabase.from("businesses").update({ plan }).eq("id", selectedId);
    setSaving(false);
    if (businessError) return toast.error("Dados comerciais salvos, mas não foi possível atualizar o plano do anúncio.");
    toast.success("Controle comercial atualizado.");
    await qc.invalidateQueries({ queryKey: ["me", "admin"] });
    await qc.invalidateQueries({ queryKey: ["businesses"] });
  };
  const registerPayment = async () => {
    if (!selectedBusiness || !expiresAt || !paidAt) return toast.error("Informe a data do pagamento e o vencimento.");
    if (expiresAt < today) return toast.error("Para liberar o anúncio, informe um vencimento de hoje em diante.");
    setSaving(true);
    const payload = { business_id: selectedId, plan, amount: amount ? Number(amount.replace(",", ".")) : null, whatsapp: whatsapp.trim() || selectedBusiness.whatsapp || null, paid_at: new Date(paidAt + "T12:00:00").toISOString(), expires_at: expiresAt };
    const result = await commercialClient.from("business_plan_subscriptions").insert(payload);
    if (result.error) { setSaving(false); return toast.error("Falha ao registrar o pagamento. Verifique a migração 0007."); }
    const { error } = await supabase.from("businesses").update({ plan, status: "publicado", rejection_reason: null }).eq("id", selectedId);
    setSaving(false);
    if (error) return toast.error("Pagamento registrado, mas não foi possível publicar o anúncio.");
    toast.success("Pagamento confirmado e anúncio publicado.");
    await qc.invalidateQueries({ queryKey: ["me", "admin"] });
    await qc.invalidateQueries({ queryKey: ["businesses"] });
    const sub = (await commercialClient.from("business_plan_subscriptions").select("*").eq("business_id", selectedId).order("created_at", { ascending: false }).limit(1)).data?.[0];
    if (sub) { setPaidAt(new Date(sub.paid_at).toISOString().slice(0, 10)); setExpiresAt(sub.expires_at); }
  };
  if (isLoading) return <p className="text-muted-foreground">Carregando anúncios e dados comerciais...</p>;
  if (error) return <p className="rounded-xl border bg-card p-4 text-sm text-destructive">Não foi possível carregar os estabelecimentos. Verifique as permissões de leitura da tabela de negócios no Supabase.</p>;
  const latest = (s: any) => s.created_at === subscriptions.filter((x: any) => x.business_id === s.business_id).reduce((v: string, x: any) => x.created_at > v ? x.created_at : v, "");
  const latestSubscriptions = subscriptions.filter((s: any) => latest(s));
  const dueToday = latestSubscriptions.filter((s: any) => s.expires_at === today);
  const dueSoon = latestSubscriptions.filter((s: any) => s.expires_at > today && s.expires_at <= soon);
  const expired = latestSubscriptions.filter((s: any) => s.expires_at < today);
  const chargeText = (name: string) => "Olá! Tudo bem? O prazo do seu anúncio " + name + " no Encontre na Rota vence hoje. Gostaria de renovar seu plano para continuar com seu estabelecimento publicado? Se tiver interesse, posso enviar os dados para pagamento via Pix.";
  const renewalText = (name: string, date: string) => "🎉 Renovação confirmada – Encontre na Rota!\n\nOlá! Seu pagamento foi confirmado e seu anúncio foi renovado com sucesso!\n\n📍 Estabelecimento: " + name + "\n📅 Novo vencimento: " + new Date(date + "T12:00:00").toLocaleDateString("pt-BR") + "\n✅ Status: Anúncio ativo e publicado.\n\nAgradecemos por continuar com o Encontre na Rota! Será um prazer seguir ajudando seu negócio a ser encontrado por mais clientes.\n\nEncontre na Rota – Seu negócio no caminho de novos clientes!";
  const statusLabel = (b: any, s: any) => !s ? "Sem controle" : s.expires_at < today ? "Vencido" : s.expires_at === today ? "Vence hoje" : s.expires_at <= soon ? "Vencendo" : b.status === "publicado" ? "Ativo" : "Não publicado";
  const statusClass = (label: string) => label === "Ativo" ? "bg-emerald-100 text-emerald-800" : label === "Vencido" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800";
  const subscriptionRows = (items: any[], empty: string) => items.length ? <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Estabelecimento</th><th className="p-2">Plano</th><th className="p-2">Vencimento</th><th className="p-2">Ação</th></tr></thead><tbody>{items.map((s) => { const b = businesses.find((x) => x.id === s.business_id); return <tr key={s.id} className="border-b"><td className="p-2">{b?.name || "Estabelecimento"}</td><td className="p-2">{s.plan}</td><td className="p-2">{new Date(s.expires_at + "T12:00:00").toLocaleDateString("pt-BR")}</td><td className="p-2"><Button size="sm" variant="outline" onClick={() => openWhatsApp(s.whatsapp || b?.whatsapp || "", chargeText(b?.name || "seu estabelecimento"))}>Cobrar pelo WhatsApp</Button></td></tr>; })}</tbody></table></div> : <p className="py-2 text-sm text-muted-foreground">{empty}</p>;
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border bg-card p-4"><p className="text-sm text-muted-foreground">Todos os anúncios</p><p className="mt-1 text-3xl font-bold">{businesses.length}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-sm text-muted-foreground">Vencendo em 7 dias</p><p className="mt-1 text-3xl font-bold">{dueToday.length + dueSoon.length}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-sm text-muted-foreground">Vencidos</p><p className="mt-1 text-3xl font-bold">{expired.length}</p></div>
    </div>
    <section className="rounded-2xl border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="font-semibold">Listagem de anúncios</h3><p className="text-sm text-muted-foreground">Clique em um estabelecimento para editar plano, pagamento e vencimento.</p></div><input className="h-10 w-full max-w-xs rounded-xl border border-input bg-background px-3 text-sm" placeholder="Buscar nome, cidade ou plano..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Estabelecimento</th><th className="p-2">Cidade</th><th className="p-2">WhatsApp</th><th className="p-2">Plano</th><th className="p-2">Vencimento</th><th className="p-2">Situação</th></tr></thead><tbody>{filteredBusinesses.map((b) => { const s = subscriptions.find((x: any) => x.business_id === b.id); const label = statusLabel(b, s); return <Fragment key={b.id}><tr className={"border-b cursor-pointer hover:bg-muted/50 " + (selectedId === b.id ? "bg-muted" : "")} onClick={() => selectBusiness(b)}><td className="p-2 font-medium">{b.name}</td><td className="p-2">{b.city}</td><td className="p-2">{b.whatsapp || "—"}</td><td className="p-2">{visiblePlanName(s?.plan || b.plan)}</td><td className="p-2">{s?.expires_at ? new Date(s.expires_at + "T12:00:00").toLocaleDateString("pt-BR") : "—"}</td><td className="p-2"><span className={"rounded-full px-2 py-1 text-xs " + statusClass(label)}>{label}</span></td></tr>{selectedId === b.id && <tr className="border-b bg-muted/20"><td colSpan={6} className="p-3 sm:p-4"><div className="rounded-xl border bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-medium uppercase tracking-wide text-primary">Editar anúncio</p><h3 className="text-xl font-semibold">{selectedBusiness.name}</h3><p className="text-sm text-muted-foreground">{selectedBusiness.city} · {selectedBusiness.status === "publicado" ? "Publicado" : "Não publicado"}</p></div><Button size="sm" variant="ghost" onClick={() => setSelectedId("")}>Fechar</Button></div>
      <div className="rounded-xl border bg-muted/30 p-4 space-y-3"><h4 className="font-semibold">Controle de Plano e Vencimentos</h4><div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Plano<select className={sel + " mt-1 w-full"} value={plan} onChange={(e) => setPlan(e.target.value)}>{planOptions.map((p) => <option key={p} value={p}>{p === "personalizado" ? "Plano personalizado" : p}</option>)}</select></label>
        <label className="text-sm">WhatsApp para cobrança<input className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="DDD + número" /></label>
        <label className="text-sm">Data do último pagamento<input type="date" className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} /></label>
        <label className="text-sm">Valor do último pagamento (R$)<input className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Ex.: 70,00" /></label>
        <label className="text-sm sm:col-span-2">Data de vencimento<input type="date" className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} /></label>
      </div><div className="flex flex-wrap gap-2"><Button onClick={saveDetails} disabled={saving}>{saving ? "Salvando..." : "Salvar alterações"}</Button><Button variant="accent" onClick={registerPayment} disabled={saving}>{saving ? "Registrando..." : "Confirmar novo Pix e renovar"}</Button><Button variant="outline" onClick={() => openWhatsApp(whatsapp || selectedBusiness.whatsapp || "", chargeText(selectedBusiness.name))}>Cobrar pelo WhatsApp</Button><Button variant="outline" onClick={() => expiresAt && openWhatsApp(whatsapp || selectedBusiness.whatsapp || "", renewalText(selectedBusiness.name, expiresAt))}>Enviar confirmação de renovação</Button></div></div>
      <p className="text-xs text-muted-foreground">Salvar alterações atualiza os dados do controle comercial. Use “Confirmar novo Pix e renovar” somente depois de conferir o recebimento; essa ação registra um novo pagamento e publica o anúncio.</p>
    </div></td></tr>}</Fragment>; })}{filteredBusinesses.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-sm text-muted-foreground">Nenhum anúncio encontrado.</td></tr>}</tbody></table></div>
    </section>

    <section className="rounded-2xl border bg-card p-4 space-y-4"><h3 className="font-semibold">Acompanhamento de vencimentos</h3><div><h4 className="mb-2 text-sm font-medium">Vencem hoje ({dueToday.length})</h4>{subscriptionRows(dueToday, "Nenhum vencimento hoje.")}</div><div><h4 className="mb-2 text-sm font-medium">Próximos 7 dias ({dueSoon.length})</h4>{subscriptionRows(dueSoon, "Nenhum vencimento nos próximos 7 dias.")}</div><div><h4 className="mb-2 text-sm font-medium">Vencidos ({expired.length})</h4>{subscriptionRows(expired, "Nenhum plano vencido.")}</div></section>
    <section className="rounded-2xl border bg-card p-4"><h3 className="font-semibold">Interesse comercial</h3><p className="text-sm text-muted-foreground">{leads.length} solicitações recebidas para os planos pagos.</p></section>
    <p className="text-xs text-muted-foreground">A cobrança e a confirmação são abertas no WhatsApp para você revisar e enviar. A despublicação automática depende da aplicação da migração 0007 e da ativação do agendamento no banco.</p>
  </div>;
}

function AdminCharges() {
  const commercialClient = supabase as unknown as SupabaseClient<CommercialDatabase>;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("todos");
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["me", "admin", "charges"],
    queryFn: async () => {
      const [businessesResult, subscriptionsResult] = await Promise.all([
        supabase.from("businesses").select("id,name,city,plan,whatsapp,status").order("name"),
        commercialClient.from("business_plan_subscriptions").select("*").order("created_at", { ascending: false }),
      ]);
      if (businessesResult.error) throw businessesResult.error;
      if (subscriptionsResult.error) throw subscriptionsResult.error;
      const latest = new Map<string, PlanSubscription>();
      for (const sub of subscriptionsResult.data ?? []) if (!latest.has(sub.business_id)) latest.set(sub.business_id, sub);
      return (businessesResult.data ?? []).map((business) => ({ ...business, subscription: latest.get(business.id) ?? null }));
    },
  });
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const rows = (data ?? []).filter((b) => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    const matchesSearch = !term || [b.name, b.city, b.plan, b.whatsapp].some((v) => (v ?? "").toLocaleLowerCase("pt-BR").includes(term));
    if (!matchesSearch) return false;
    const sub = b.subscription;
    if (filter === "cobrados") return !!sub?.charge_sent_at;
    if (filter === "pendentes") return !!sub && !sub.charge_sent_at;
    if (filter === "vencidos") return !!sub && sub.expires_at < today.toISOString().slice(0, 10);
    if (filter === "proximos") { const due = sub?.expires_at; return !!due && due >= today.toISOString().slice(0, 10) && due <= new Date(today.getTime() + 7 * 864e5).toISOString().slice(0, 10); }
    return true;
  }).sort((a, b) => (a.subscription?.expires_at ?? "9999-12-31").localeCompare(b.subscription?.expires_at ?? "9999-12-31"));
  const markCharged = async (sub: PlanSubscription, charged: boolean) => {
    const { error } = await commercialClient.from("business_plan_subscriptions").update({ charge_sent_at: charged ? new Date().toISOString() : null }).eq("id", sub.id);
    if (error) return toast.error("Não foi possível atualizar o controle de cobrança. Verifique a migração 0010.");
    toast.success(charged ? "Cobrança marcada como enviada." : "Cobrança desmarcada.");
    await qc.invalidateQueries({ queryKey: ["me", "admin", "charges"] });
    await qc.invalidateQueries({ queryKey: ["me", "admin", "commercial"] });
  };
  const openCharge = (business: any) => {
    const sub = business.subscription;
    const phone = (sub?.whatsapp || business.whatsapp || "").replace(/\D/g, "");
    if (!phone) return toast.error("Cadastre o WhatsApp do responsável em Planos e comercial.");
    const due = sub?.expires_at ? new Date(sub.expires_at + "T12:00:00").toLocaleDateString("pt-BR") : "a definir";
    const message = sub?.expires_at
      ? "Olá! Tudo bem? O prazo do anúncio " + business.name + " no Encontre na Rota vence em " + due + ". Gostaria de renovar seu plano para continuar com seu estabelecimento publicado? Se tiver interesse, posso enviar os dados para pagamento via Pix."
      : "Olá! Tudo bem? Gostaria de conversar sobre a ativação ou renovação do anúncio " + business.name + " no Encontre na Rota.";
    window.open("https://wa.me/" + (phone.startsWith("55") ? phone : "55" + phone) + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  };
  const daysOfPlan = (sub: PlanSubscription | null) => {
    if (!sub?.paid_at || !sub.expires_at) return "—";
    const start = new Date(sub.paid_at); start.setHours(0, 0, 0, 0);
    const end = new Date(sub.expires_at + "T12:00:00"); end.setHours(0, 0, 0, 0);
    return String(Math.max(1, Math.round((end.getTime() - start.getTime()) / 864e5) + 1));
  };
  const money = (value: number | null | undefined) => value == null ? "—" : value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando listagem de cobranças...</p>;
  if (error) return <div className="rounded-2xl border bg-card p-4 text-sm text-destructive">Não foi possível carregar os dados de cobrança. Verifique se a migração 0007 foi aplicada e se a coluna charge_sent_at da migração 0010 já existe no banco.</div>;
  const all = data ?? [];
  const pendingCount = all.filter((b) => b.subscription && !b.subscription.charge_sent_at).length;
  const chargedCount = all.filter((b) => b.subscription?.charge_sent_at).length;
  return <div className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border bg-card p-4"><p className="text-sm text-muted-foreground">Anúncios listados</p><p className="mt-1 text-2xl font-bold tabular-nums">{all.length}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-sm text-muted-foreground">Cobranças pendentes</p><p className="mt-1 text-2xl font-bold tabular-nums">{pendingCount}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-sm text-muted-foreground">Já cobrados</p><p className="mt-1 text-2xl font-bold tabular-nums">{chargedCount}</p></div>
    </div>
    <section className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div><h3 className="font-semibold">Controle de cobranças</h3><p className="text-sm text-muted-foreground">A cobrança abre no WhatsApp. Marque “Já cobrado?” depois de enviar a mensagem.</p></div>
        <div className="flex flex-col gap-2 sm:flex-row"><input aria-label="Buscar anúncio" className="h-10 min-w-0 rounded-xl border border-input bg-background px-3 text-sm sm:w-64" placeholder="Buscar anúncio, cidade ou plano..." value={search} onChange={(e) => setSearch(e.target.value)} /><select aria-label="Filtrar cobranças" className={sel} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="todos">Todos os anúncios</option><option value="pendentes">Não cobrados</option><option value="cobrados">Já cobrados</option><option value="proximos">Vencem em 7 dias</option><option value="vencidos">Vencidos</option></select></div>
      </div>
      <p className="mb-2 text-xs text-muted-foreground">Mostrando {rows.length} de {all.length} anúncios · Ordenados pelo vencimento mais próximo.</p>
      <div className="overflow-x-auto"><table className="w-full min-w-[1180px] text-sm">
        <thead><tr className="border-b bg-muted/40 text-left"><th className="p-3">Nº</th><th className="p-3">Plano</th><th className="p-3">Título do anúncio</th><th className="p-3">Despublicar em</th><th className="p-3">WhatsApp</th><th className="p-3">Cidade</th><th className="p-3">Cobrar</th><th className="p-3">Já cobrado?</th><th className="p-3">Dias do plano</th><th className="p-3">Último pagamento</th></tr></thead>
        <tbody>{rows.map((b, index) => { const sub = b.subscription; const due = sub?.expires_at ? new Date(sub.expires_at + "T12:00:00") : null; const expired = !!due && due < today; return <tr key={b.id} className="border-b last:border-0 hover:bg-muted/30">
          <td className="p-3 tabular-nums text-muted-foreground">{index + 1}</td><td className="p-3">{sub?.plan || b.plan || "—"}</td><td className="p-3 font-medium">{b.name}</td><td className="p-3"><span className={expired ? "font-semibold text-destructive" : ""}>{due ? due.toLocaleDateString("pt-BR") : "—"}</span></td><td className="p-3 whitespace-nowrap">{sub?.whatsapp || b.whatsapp || "—"}</td><td className="p-3">{b.city}</td>
          <td className="p-3"><Button size="sm" variant="outline" onClick={() => openCharge(b)}><MessageSquare className="mr-1.5 size-3.5" />Cobrar</Button></td>
          <td className="p-3">{sub ? <button type="button" onClick={() => markCharged(sub, !sub.charge_sent_at)} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${sub.charge_sent_at ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground"}`}><span className={`size-2 rounded-full ${sub.charge_sent_at ? "bg-emerald-600" : "bg-muted-foreground"}`} />{sub.charge_sent_at ? "Sim" : "Não"}</button> : <span className="text-xs text-muted-foreground">Sem pagamento</span>}</td>
          <td className="p-3 tabular-nums">{daysOfPlan(sub)}</td><td className="p-3 whitespace-nowrap">{money(sub?.amount)}</td>
        </tr>; })}{rows.length === 0 && <tr><td colSpan={10} className="p-8 text-center text-muted-foreground">Nenhum anúncio encontrado para este filtro.</td></tr>}</tbody>
      </table></div>
    </section>
  </div>;
}

function AdminUsers() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["me", "admin", "users"],
    queryFn: async () => {
      const [businesses, roles] = await Promise.all([
        supabase.from("businesses").select("id,name,owner_id,status,city,plan").not("owner_id", "is", null).order("name"),
        supabase.from("user_roles").select("user_id,role"),
      ]);
      if (businesses.error) throw businesses.error;
      if (roles.error) throw roles.error;
      const grouped = new Map<string, { userId: string; businesses: typeof businesses.data; role: string }>();
      for (const role of roles.data ?? []) grouped.set(role.user_id, { userId: role.user_id, businesses: [], role: role.role });
      for (const business of businesses.data ?? []) {
        if (!business.owner_id) continue;
        const item = grouped.get(business.owner_id) ?? { userId: business.owner_id, businesses: [], role: "user" };
        item.businesses.push(business);
        grouped.set(business.owner_id, item);
      }
      return Array.from(grouped.values()).sort((a, b) => b.businesses.length - a.businesses.length);
    },
  });
  const rows = (data ?? []).filter((u) => [u.userId, ...u.businesses.map((b) => b.name)].some((v) => v.toLocaleLowerCase("pt-BR").includes(search.trim().toLocaleLowerCase("pt-BR"))));
  if (isLoading) return <p className="text-muted-foreground">Carregando contas...</p>;
  if (error) return <p className="rounded-xl border bg-card p-4 text-sm text-destructive">Não foi possível carregar as contas. Verifique as permissões de leitura das tabelas administrativas.</p>;
  return <div className="space-y-4">
    <div className="rounded-2xl border bg-card p-3"><input aria-label="Buscar usuário" className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm" placeholder="Buscar por ID da conta ou nome do estabelecimento..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
    <p className="text-sm text-muted-foreground">{rows.length} conta(s) listada(s). A listagem inclui responsáveis por estabelecimentos e contas com papel administrativo.</p>
    {rows.length ? <ul className="space-y-3">{rows.map((u) => <li key={u.userId} className="rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{u.role === "admin" ? "Administrador" : "Conta de usuário"}</p><p className="break-all font-mono text-xs text-muted-foreground">{u.userId}</p></div><span className="rounded-full bg-secondary px-3 py-1 text-xs">{u.businesses.length} estabelecimento(s)</span></div>
      {u.businesses.length ? <div className="mt-3 space-y-2">{u.businesses.map((b) => <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm"><span>{b.name} · {b.city} · {b.status}</span><Button size="sm" variant="outline" onClick={() => { const email = prompt("E-mail da conta que receberá este estabelecimento (precisa já ter cadastro):"); if (!email?.trim()) return; void (async () => { const { data: result, error: rpcError } = await supabase.rpc("admin_transfer_business", { _business_id: b.id, _email: email.trim() }); if (rpcError) return toast.error("Não foi possível transferir o estabelecimento."); if (result === "not_found") return toast.error("Nenhuma conta encontrada com esse e-mail."); toast.success("Estabelecimento transferido."); await qc.invalidateQueries({ queryKey: ["me", "admin", "users"] }); await qc.invalidateQueries({ queryKey: ["me", "admin", "businesses"] }); })(); }}>Transferir estabelecimento</Button></div>)}</div> : <p className="mt-2 text-sm text-muted-foreground">Conta administrativa sem estabelecimento vinculado.</p>}
    </li>)}</ul> : <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground">Nenhuma conta encontrada.</p>}
    <p className="text-xs text-muted-foreground">Limitação atual: o banco não disponibiliza e-mails/perfis de usuários nem um campo de bloqueio. Para proteger as contas, esta tela não permite bloquear ou excluir usuários; apenas relaciona responsáveis e oferece transferência de estabelecimentos pela função administrativa existente.</p>
  </div>;
}

function Interests() {
  const { data = [] } = useQuery({
    queryKey: ["me", "admin", "interests"],
    queryFn: async () => (await supabase.from("plan_interests").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  if (!data.length) return <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground">Nenhum interessado ainda.</p>;
  return (
    <div className="overflow-x-auto rounded-2xl bg-card shadow-sm">
      <table className="w-full text-sm">
        <thead><tr className="border-b text-left"><th className="p-3">Nome</th><th className="p-3">E-mail</th><th className="p-3">WhatsApp</th><th className="p-3">Plano</th><th className="p-3">Data</th></tr></thead>
        <tbody>{data.map((i) => <tr key={i.id} className="border-b last:border-0"><td className="p-3">{i.name}</td><td className="p-3">{i.email}</td><td className="p-3">{i.whatsapp}</td><td className="p-3">{i.plan}</td><td className="p-3">{new Date(i.created_at).toLocaleDateString("pt-BR")}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
