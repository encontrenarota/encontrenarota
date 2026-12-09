import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CATEGORIES, CITIES, getCategory, getCity } from "@/lib/constants";
import { useAuth } from "@/lib/auth";
import { AlertCircle, Building2, FileText, Image, KeyRound, Layers3, MessageSquare, PackagePlus, Pencil, Search, ShieldCheck, Users, X } from "lucide-react";
import { ChangePassword } from "@/components/ChangePassword";
import { AdminSubcategories, AdminPages } from "@/components/AdminContent";
import { AdminBranding } from "@/components/AdminBranding";
import { AdminImport } from "@/components/AdminImport";
import { AdminBusinessActions } from "@/components/AdminBusinessActions";
import { Edit, Photos, type B } from "./painel";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Administração - Encontre na Rota" }, { name: "description", content: "Administre os negócios e a identidade do Encontre na Rota." }, { property: "og:title", content: "Administração - Encontre na Rota" }, { property: "og:description", content: "Administração do guia Encontre na Rota." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const { isAdmin, loading } = useAuth();
  const [tab, setTab] = useState<"negocios" | "denuncias" | "interessados" | "subcategorias" | "paginas" | "logomarcas" | "importar" | "senha">("negocios");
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
  const groups = [
    { title: "Operação", items: [{ id: "negocios", label: "Negócios", icon: Building2, count: stats?.pending }, { id: "denuncias", label: "Denúncias", icon: AlertCircle, count: stats?.reports }, { id: "interessados", label: "Interessados", icon: Users, count: undefined }] },
    { title: "Conteúdo do site", items: [{ id: "subcategorias", label: "Subcategorias", icon: Layers3, count: undefined }, { id: "paginas", label: "Termos e privacidade", icon: FileText, count: undefined }, { id: "logomarcas", label: "Logomarcas", icon: Image, count: undefined }] },
    { title: "Ferramentas", items: [{ id: "importar", label: "Importar CSV", icon: PackagePlus, count: undefined }, { id: "senha", label: "Segurança", icon: KeyRound, count: undefined }] },
  ] as const;
  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-medium text-primary">ENCONTRE NA ROTA</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Painel administrativo</h1><p className="mt-1 text-sm text-muted-foreground">Gerencie estabelecimentos, conteúdo e configurações do guia.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" /> Acesso de administrador</span>
      </header>
      <section aria-label="Resumo do site" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Estabelecimentos", value: stats?.all, icon: Building2, note: "Cadastrados no guia" },
          { label: "Publicados", value: stats?.published, icon: ShieldCheck, note: "Visíveis no site" },
          { label: "Em análise", value: stats?.pending, icon: AlertCircle, note: "Aguardando aprovação", attention: !!stats?.pending },
          { label: "Denúncias abertas", value: stats?.reports, icon: MessageSquare, note: "Avaliações sinalizadas", attention: !!stats?.reports },
        ].map((item) => <div key={item.label} className="rounded-2xl border bg-card p-4 shadow-sm"><div className="flex items-center justify-between gap-2"><span className="text-sm text-muted-foreground">{item.label}</span><item.icon className={`h-4 w-4 ${item.attention ? "text-amber-600" : "text-muted-foreground"}`} /></div><p className="mt-2 text-3xl font-bold tabular-nums">{item.value ?? "—"}</p><p className="mt-1 text-xs text-muted-foreground">{item.note}</p></div>)}
      </section>
      <section className="space-y-3">
        <div><h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Áreas administrativas</h2><p className="mt-1 text-sm text-muted-foreground">Escolha o que deseja gerenciar.</p></div>
        <div className="grid gap-3 lg:grid-cols-3">
          {groups.map((group) => <div key={group.title} className="rounded-2xl border bg-card p-3"><h3 className="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.title}</h3><div className="grid gap-1">
            {group.items.map((item) => { const active = tab === item.id; return <Button key={item.id} variant={active ? "secondary" : "ghost"} className={`h-auto min-h-11 justify-start gap-3 rounded-xl px-3 py-2 ${active ? "font-semibold ring-1 ring-primary/20" : ""}`} onClick={() => setTab(item.id)}><item.icon className="h-4 w-4 shrink-0" /><span className="flex-1 text-left">{item.label}</span>{item.count !== undefined && item.count > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{item.count}</span>}</Button>; })}
          </div></div>)}
        </div>
      </section>
      <section className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"><h2 className="text-xl font-semibold">{groups.flatMap((g) => g.items).find((item) => item.id === tab)?.label}</h2>{tab === "negocios" && <span className="text-sm text-muted-foreground">{stats?.all ?? "—"} estabelecimentos no total</span>}</div>
        {tab === "negocios" && <Businesses />}{tab === "denuncias" && <Reports />}{tab === "interessados" && <Interests />}{tab === "subcategorias" && <AdminSubcategories />}{tab === "paginas" && <AdminPages />}{tab === "logomarcas" && <AdminBranding />}{tab === "importar" && <AdminImport />}{tab === "senha" && <ChangePassword />}
      </section>
    </div>
  );
}
const sel = "h-11 rounded-xl border border-input bg-card px-3 text-sm";

function Businesses() {
  const qc = useQueryClient();
  const [f, setF] = useState({ status: "", plan: "", city: "", cat: "" });
  const [report, setReport] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [search, setSearch] = useState("");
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
      {!isLoading && <p className="text-sm text-muted-foreground">Mostrando {visibleData.length} de {data.length} estabelecimento(s).</p>}
      {isLoading ? <p className="text-muted-foreground">Carregando...</p> : visibleData.length === 0 ? <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground">Nenhum negócio encontrado com esses filtros.</p> : (
        <ul className="space-y-3">
          {visibleData.map((b) => (
            <li key={b.id} className="rounded-2xl bg-card p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold">{b.name} {b.is_sample && <span className="text-xs text-muted-foreground">(exemplo)</span>}</p>
                  <p className="text-sm text-muted-foreground">{getCategory(b.category)?.pt} · {getCity(b.city)?.name} · {b.status} {b.verified && "· verificado"}</p>
                  {b.rejection_reason && <p className="text-sm text-destructive">Motivo: {b.rejection_reason}</p>}
                </div>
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
    queryFn: async () => (await supabase.from("businesses").select("*, photos:business_photos(*)").eq("id", id).single()).data as unknown as B | null,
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
