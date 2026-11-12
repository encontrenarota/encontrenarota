import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CATEGORIES, CITIES, getCategory, getCity } from "@/lib/constants";
import { useAuth } from "@/lib/auth";
import { Pencil, X } from "lucide-react";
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
  const { data: pending = 0 } = useQuery({
    queryKey: ["me", "admin", "pending"],
    enabled: isAdmin,
    queryFn: async () => (await supabase.from("businesses").select("id", { count: "exact", head: true }).eq("status", "em_analise")).count ?? 0,
  });
  if (loading) return <p className="p-10 text-muted-foreground">Carregando...</p>;
  if (!isAdmin) return <div className="mx-auto max-w-md px-4 py-16 text-center"><h1 className="text-2xl font-bold">Acesso restrito</h1><p className="mt-2 text-muted-foreground">Esta área é só para administradores.</p></div>;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-bold">Administração</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant={tab === "negocios" ? "default" : "outline"} onClick={() => setTab("negocios")}>Negócios {pending > 0 && <span className="rounded-full bg-sun px-2 text-xs text-sun-foreground">{pending} em análise</span>}</Button>
        <Button variant={tab === "denuncias" ? "default" : "outline"} onClick={() => setTab("denuncias")}>Denúncias</Button>
        <Button variant={tab === "interessados" ? "default" : "outline"} onClick={() => setTab("interessados")}>Interessados nos planos</Button>
        <Button variant={tab === "subcategorias" ? "default" : "outline"} onClick={() => setTab("subcategorias")}>Subcategorias</Button>
        <Button variant={tab === "paginas" ? "default" : "outline"} onClick={() => setTab("paginas")}>Termos e Privacidade</Button>
        <Button variant={tab === "logomarcas" ? "default" : "outline"} onClick={() => setTab("logomarcas")}>Logomarcas</Button>
        <Button variant={tab === "importar" ? "default" : "outline"} onClick={() => setTab("importar")}>Importar CSV</Button>
        <Button variant={tab === "senha" ? "default" : "outline"} onClick={() => setTab("senha")}>Alterar senha</Button>
      </div>
      <div className="mt-6">
        {tab === "negocios" && <Businesses />}
        {tab === "denuncias" && <Reports />}
        {tab === "interessados" && <Interests />}
        {tab === "subcategorias" && <AdminSubcategories />}
        {tab === "paginas" && <AdminPages />}
        {tab === "logomarcas" && <AdminBranding />}
        {tab === "importar" && <AdminImport />}
        {tab === "senha" && <ChangePassword />}
      </div>
    </div>
  );
}

const sel = "h-11 rounded-xl border border-input bg-card px-3 text-sm";

function Businesses() {
  const qc = useQueryClient();
  const [f, setF] = useState({ status: "", plan: "", city: "", cat: "" });
  const [report, setReport] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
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
  const update = async (id: string, patch: Record<string, unknown>, msg: string) => {
    const { error } = await supabase.from("businesses").update(patch as never).eq("id", id);
    if (error) return toast.error("Falha na ação.");
    toast.success(msg);
    qc.invalidateQueries({ queryKey: ["me", "admin"] });
    qc.invalidateQueries({ queryKey: ["businesses"] });
  };
  return (
    <div className="space-y-4">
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
      {isLoading ? <p className="text-muted-foreground">Carregando...</p> : data.length === 0 ? <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground">Nenhum negócio com esses filtros.</p> : (
        <ul className="space-y-3">
          {data.map((b) => (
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
