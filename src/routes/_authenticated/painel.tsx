import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import QRCode from "qrcode";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LayoutDashboard, Pencil, Images, Star, BarChart3, Crown, Trash2, ArrowUp, ArrowDown, Download, Flag, KeyRound } from "lucide-react";
import { ChangePassword } from "@/components/ChangePassword";
import { supabase } from "@/integrations/supabase/client";
import { BusinessForm, emptyForm, toRow, type BusinessFormValues } from "@/components/BusinessForm";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { maskPhone, type Hours } from "@/lib/business";
import { PLANS } from "@/lib/constants";
import { signedBusinessPhotoUrls, uploadBusinessPhoto } from "@/lib/photos";
import { PlansGrid, InterestDialog } from "@/routes/planos";

const TABS = [
  { id: "visao", label: "Visão geral", I: LayoutDashboard },
  { id: "editar", label: "Editar", I: Pencil },
  { id: "fotos", label: "Fotos", I: Images },
  { id: "avaliacoes", label: "Avaliações", I: Star },
  { id: "relatorios", label: "Relatórios", I: BarChart3 },
  { id: "plano", label: "Meu plano", I: Crown },
  { id: "senha", label: "Senha", I: KeyRound },
] as const;
type Tab = (typeof TABS)[number]["id"];

export const Route = createFileRoute("/_authenticated/painel")({
  validateSearch: (s: Record<string, unknown>): { id?: string; aba?: Tab } => ({
    ...(typeof s.id === "string" ? { id: s.id } : {}),
    ...(TABS.some((t) => t.id === s.aba) ? { aba: s.aba as Tab } : {}),
  }),
  head: () => ({ meta: [{ title: "Meu painel - Encontre na Rota" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

const STATUS: Record<string, { l: string; c: string }> = {
  em_analise: { l: "Em análise", c: "bg-sun text-sun-foreground" },
  publicado: { l: "Publicado", c: "bg-primary text-primary-foreground" },
  reprovado: { l: "Reprovado", c: "bg-destructive text-destructive-foreground" },
};

function Page() {
  const { user } = Route.useRouteContext();
  const { id, aba = "visao" } = Route.useSearch();
  const navigate = useNavigate({ from: "/painel" });
  const { data: list, isLoading } = useQuery({
    queryKey: ["me", "businesses", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("businesses").select("*, photos:business_photos(*)").eq("owner_id", user.id).order("created_at");
      if (error) throw error;
      return signedBusinessPhotoUrls(data ?? []);
    },
  });
  if (isLoading) return <div className="mx-auto max-w-6xl px-4 py-10 text-muted-foreground">Carregando seu painel...</div>;
  if (!list?.length)
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Você ainda não tem negócios</h1>
        <p className="mt-2 text-muted-foreground">Cadastre o seu grátis em poucos minutos.</p>
        <Button asChild variant="accent" className="mt-6"><Link to="/cadastrar">Cadastrar meu negócio</Link></Button>
        <div className="mt-10 text-left"><ChangePassword /></div>
      </div>
    );
  const b = list.find((x) => x.id === id) ?? list[0];
  const go = (t: Tab) => navigate({ search: { id: b.id, aba: t } });

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 lg:pb-10">
      <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{b.name}</h1>
          <span className={`mt-1 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[b.status].c}`}>{STATUS[b.status].l}</span>
        </div>
        {list.length > 1 && (
          <select aria-label="Escolher negócio" value={b.id} onChange={(e) => navigate({ search: { id: e.target.value, aba } })} className="h-11 max-w-48 rounded-xl border border-input bg-card px-3 text-sm">
            {list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        )}
      </div>
      {b.status === "reprovado" && b.rejection_reason && (
        <div role="alert" className="mb-4 rounded-xl border border-destructive bg-card p-4 text-sm"><strong>Motivo da reprovação:</strong> {b.rejection_reason}. Edite as informações para reenviar.</div>
      )}
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Painel" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-7 border-t bg-card lg:static lg:flex lg:flex-col lg:gap-1 lg:self-start lg:rounded-2xl lg:border-0 lg:p-2 lg:shadow-sm">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => go(t.id)} aria-current={aba === t.id ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-medium lg:min-h-11 lg:flex-row lg:justify-start lg:gap-2 lg:rounded-lg lg:px-3 lg:text-sm ${aba === t.id ? "text-primary lg:bg-secondary" : "text-muted-foreground"}`}>
              <t.I className="size-5" />{t.label}
            </button>
          ))}
        </nav>
        <div className="min-w-0">
          {aba === "visao" && <Overview b={b} go={go} />}
          {aba === "editar" && <Edit b={b} />}
          {aba === "fotos" && <Photos b={b} userId={user.id} />}
          {aba === "avaliacoes" && <ReviewsTab b={b} />}
          {aba === "relatorios" && <Reports b={b} />}
          {aba === "plano" && <PlanTab b={b} />}
          {aba === "senha" && <ChangePassword />}
        </div>
      </div>
    </div>
  );
}

export type B = { id: string; slug: string; name: string; plan: string; status: string; [k: string]: unknown; photos: { id: string; url: string; position: number; is_main: boolean; storage_path: string | null }[] };

type DailyEvent = { d: string; kind: string; n: number };
type EventReport = { totals: Record<string, number>; daily: DailyEvent[] };
const EMPTY_REPORT: EventReport = { totals: {}, daily: [] };

function useEventReport(businessId: string, days: number) {
  return useQuery({
    queryKey: ["me", "events", businessId, days],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_business_event_report", { _business_id: businessId, _days: days });
      if (error) throw error;
      return (data ?? EMPTY_REPORT) as unknown as EventReport;
    },
  });
}
function useMyReviews(businessId: string) {
  return useQuery({
    queryKey: ["me", "reviews", businessId],
    queryFn: async () => {
      const { data } = await supabase.from("reviews").select("*, reply:review_replies(*)").eq("business_id", businessId).order("created_at", { ascending: false });
      return data ?? [];
    },
  });
}

function count(report: EventReport, kind: string) { return report.totals[kind] ?? 0; }

function Overview({ b, go }: { b: B; go: (t: Tab) => void }) {
  const { data: report = EMPTY_REPORT } = useEventReport(b.id, 30);
  const { data: rv = [] } = useMyReviews(b.id);
  const avg = rv.length ? (rv.reduce((s, r) => s + r.rating, 0) / rv.length).toFixed(1).replace(".", ",") : "—";
  const chart = daily(report.daily, 30);
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">Últimos 30 dias · Plano {PLANS.find((p) => p.id === b.plan)?.name}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[["Visualizações", count(report, "view")], ["Cliques WhatsApp", count(report, "whatsapp")], ["Cliques telefone", count(report, "phone")], ["Site/Instagram", count(report, "website") + count(report, "instagram")], ["Avaliações", rv.length], ["Nota média", avg]].map(([l, n]) => (
          <div key={l} className="rounded-2xl bg-card p-4 shadow-sm"><p className="font-display text-2xl font-bold text-primary">{n}</p><p className="text-sm text-muted-foreground">{l}</p></div>
        ))}
      </div>
      <div className="rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Visualizações por dia</h2>
        <div className="h-56"><ResponsiveContainer><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="d" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} width={28} /><Tooltip /><Bar dataKey="views" name="Visualizações" fill="var(--brand-forest)" radius={4} /></BarChart></ResponsiveContainer></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="accent" onClick={() => go("editar")}>Editar informações</Button>
        <Button variant="outline" onClick={() => go("fotos")}>Gerenciar fotos</Button>
        {b.status === "publicado" && <Button asChild variant="outline"><Link to="/negocio/$slug" params={{ slug: b.slug }}>Ver minha página</Link></Button>}
      </div>
    </div>
  );
}

function daily(events: DailyEvent[], days: number) {
  const out: { d: string; key: string; views: number; whatsapp: number; phone: number; website: number; instagram: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(Date.now() - i * 864e5);
    out.push({ key: dt.toISOString().slice(0, 10), d: dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), views: 0, whatsapp: 0, phone: 0, website: 0, instagram: 0 });
  }
  for (const event of events) {
    const row = out.find((o) => o.key === event.d);
    if (!row) continue;
    if (event.kind === "view") row.views += event.n;
    else if (event.kind === "whatsapp") row.whatsapp += event.n;
    else if (event.kind === "phone") row.phone += event.n;
    else if (event.kind === "website") row.website += event.n;
    else if (event.kind === "instagram") row.instagram += event.n;
  }
  return out;
}

export function Edit({ b }: { b: B }) {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const s = (k: string) => (b[k] == null ? "" : String(b[k]));
  const initial: BusinessFormValues = {
    ...emptyForm, name: b.name, category: s("category"), subcategory: s("subcategory"), description: s("description"), city: s("city"),
    address: s("address"), maps_url: s("maps_url"), lat: s("lat"), lng: s("lng"), whatsapp: maskPhone(s("whatsapp")), phone: maskPhone(s("phone")),
    email: s("email"), website: s("website"), instagram: s("instagram"), price_range: s("price_range"), payments: (b.payments as string[]) ?? [],
    google_reviews_url: s("google_reviews_url"), hours: (b.hours as Hours) ?? {},
  };
  const save = async (v: BusinessFormValues) => {
    if (!v.name.trim() || !v.category || !v.city || !v.whatsapp) return toast.error("Nome, categoria, cidade e WhatsApp são obrigatórios.");
    setSaving(true);
    const { data, error } = await supabase.from("businesses").update(toRow(v)).eq("id", b.id).select("status").single();
    setSaving(false);
    if (error) return toast.error("Não foi possível salvar.");
    toast.success(data.status === "em_analise" && b.status !== "em_analise" ? "Salvo! Seu negócio voltou para análise." : "Alterações salvas!");
    qc.invalidateQueries({ queryKey: ["me"] });
    qc.invalidateQueries({ queryKey: ["businesses"] });
  };
  return <BusinessForm key={b.id} initial={initial} onSubmit={save} saving={saving} />;
}

export function Photos({ b, userId }: { b: B; userId: string }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const limit = PLANS.find((p) => p.id === b.plan)?.photos ?? 3;
  const photos = [...b.photos].sort((x, y) => x.position - y.position);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["me"] }); qc.invalidateQueries({ queryKey: ["businesses"] }); };

  const add = async (files: FileList | File[]) => {
    const arr = Array.from(files).slice(0, limit - photos.length);
    if (!arr.length) return toast.error(`Limite de ${limit} fotos do seu plano.`);
    setBusy(true);
    try {
      let pos = photos.length ? Math.max(...photos.map((p) => p.position)) + 1 : 0;
      for (const f of arr) {
        const { url, path } = await uploadBusinessPhoto(userId, b.id, f);
        const { error } = await supabase.from("business_photos").insert({ business_id: b.id, url, storage_path: path, position: pos++, is_main: photos.length === 0 && pos === 1 });
        if (error) throw new Error(error.message.includes("Limite") ? error.message : "Falha ao salvar foto.");
      }
      toast.success("Fotos enviadas!");
    } catch (e) { toast.error((e as Error).message); }
    setBusy(false);
    refresh();
  };
  const setMain = async (id: string) => {
    await supabase.from("business_photos").update({ is_main: false }).eq("business_id", b.id);
    await supabase.from("business_photos").update({ is_main: true }).eq("id", id);
    refresh();
  };
  const move = async (i: number, dir: -1 | 1) => {
    const a = photos[i], c = photos[i + dir];
    if (!a || !c) return;
    await supabase.from("business_photos").update({ position: c.position }).eq("id", a.id);
    await supabase.from("business_photos").update({ position: a.position }).eq("id", c.id);
    refresh();
  };
  const remove = async (p: B["photos"][number]) => {
    if (!confirm("Excluir esta foto?")) return;
    await supabase.from("business_photos").delete().eq("id", p.id);
    if (p.storage_path) await supabase.storage.from("business-photos").remove([p.storage_path]);
    refresh();
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{photos.length} de {limit} fotos · Dica: use fotos horizontais, bem iluminadas. JPG, PNG ou WEBP até 5 MB.</p>
      {photos.length < limit && (
        <label htmlFor="up" onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
          className={`flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center ${drag ? "border-primary bg-secondary" : "border-input bg-card"}`}>
          <Images className="size-8 text-muted-foreground" />
          <span className="mt-2 font-semibold">{busy ? "Enviando..." : "Arraste fotos aqui ou toque para escolher"}</span>
          <input id="up" type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => e.target.files && add(e.target.files)} />
        </label>
      )}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((p, i) => (
          <li key={p.id} className="overflow-hidden rounded-2xl bg-card shadow-sm">
            <div className="relative aspect-video"><img src={p.url} alt={`Foto ${i + 1}`} className="absolute inset-0 h-full w-full object-cover" />{p.is_main && <span className="absolute left-2 top-2 rounded-full bg-sun px-2 py-0.5 text-xs font-semibold text-sun-foreground">Principal</span>}</div>
            <div className="flex gap-1 p-2">
              {!p.is_main && <Button size="sm" variant="outline" onClick={() => setMain(p.id)}>Principal</Button>}
              <Button size="sm" variant="ghost" aria-label="Mover para trás" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp /></Button>
              <Button size="sm" variant="ghost" aria-label="Mover para frente" onClick={() => move(i, 1)} disabled={i === photos.length - 1}><ArrowDown /></Button>
              <Button size="sm" variant="ghost" aria-label="Excluir foto" className="ml-auto text-destructive" onClick={() => remove(p)}><Trash2 /></Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReviewsTab({ b }: { b: B }) {
  const qc = useQueryClient();
  const { data: rv = [] } = useMyReviews(b.id);
  const [qr, setQr] = useState("");
  const [link, setLink] = useState("");
  useEffect(() => {
    const l = `${window.location.origin}/negocio/${b.slug}#avaliacoes`;
    setLink(l);
    QRCode.toDataURL(l, { width: 512, margin: 1, color: { dark: "#174F3C" } }).then(setQr);
  }, [b.slug]);
  const msg = `Olá! Obrigado pela visita ao ${b.name}. Sua opinião é muito importante: avalie a gente no Encontre na Rota: ${link}`;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-2xl bg-card p-5 shadow-sm sm:grid-cols-[1fr_auto]">
        <div className="min-w-0 space-y-2">
          <h2 className="font-semibold">Peça avaliações aos clientes</h2>
          <p className="break-all rounded-lg bg-muted p-2 text-sm">{link}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(link); toast.success("Link copiado!"); }}>Copiar link</Button>
            <Button size="sm" variant="whatsapp" asChild><a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">Enviar pelo WhatsApp</a></Button>
            {qr && <Button size="sm" variant="outline" asChild><a href={qr} download={`qrcode-${b.slug}.png`}><Download /> Baixar QR Code</a></Button>}
          </div>
        </div>
        {qr && <img src={qr} alt="QR Code para avaliar" className="h-36 w-36" />}
      </div>
      {rv.length === 0 ? <p className="text-muted-foreground">Nenhuma avaliação ainda.</p> : (
        <ul className="space-y-3">{rv.map((r) => <ReviewItem key={r.id} r={r} businessId={b.id} onDone={() => qc.invalidateQueries({ queryKey: ["me", "reviews", b.id] })} />)}</ul>
      )}
    </div>
  );
}

function ReviewItem({ r, businessId, onDone }: { r: { id: string; author_name: string; rating: number; comment: string | null; created_at: string; reply: { body: string } | { body: string }[] | null }; businessId: string; onDone: () => void }) {
  const existing = Array.isArray(r.reply) ? r.reply[0] : r.reply;
  const [text, setText] = useState(existing?.body ?? "");
  const [editing, setEditing] = useState(false);
  const save = async () => {
    if (!text.trim()) return;
    const { error } = existing
      ? await supabase.from("review_replies").update({ body: text.trim(), updated_at: new Date().toISOString() }).eq("review_id", r.id)
      : await supabase.from("review_replies").insert({ review_id: r.id, business_id: businessId, body: text.trim() });
    if (error) return toast.error("Não foi possível salvar a resposta.");
    toast.success("Resposta publicada!"); setEditing(false); onDone();
  };
  const report = async () => {
    const reason = prompt("Por que você quer denunciar esta avaliação?");
    if (!reason?.trim()) return;
    const { error } = await supabase.from("review_reports").insert({ review_id: r.id, business_id: businessId, reason: reason.trim().slice(0, 500) });
    error ? toast.error("Falha ao denunciar.") : toast.success("Denúncia enviada ao administrador.");
  };
  return (
    <li className="rounded-2xl bg-card p-4 shadow-sm">
      <div className="flex justify-between gap-2"><p className="font-semibold">{r.author_name} · {"★".repeat(r.rating)}</p><span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("pt-BR")}</span></div>
      {r.comment && <p className="mt-1">{r.comment}</p>}
      {existing && !editing && <div className="mt-3 rounded-xl bg-secondary p-3 text-sm"><strong>Sua resposta:</strong> {existing.body}</div>}
      {editing && <div className="mt-3 space-y-2"><Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} aria-label="Resposta" /><Button size="sm" variant="accent" onClick={save}>Publicar resposta</Button></div>}
      <div className="mt-3 flex gap-2">
        {!editing && <Button size="sm" variant="outline" onClick={() => setEditing(true)}>{existing ? "Editar resposta" : "Responder"}</Button>}
        <Button size="sm" variant="ghost" onClick={report}><Flag /> Denunciar</Button>
      </div>
    </li>
  );
}

function Reports({ b }: { b: B }) {
  const [days, setDays] = useState(30);
  const { data: report = EMPTY_REPORT } = useEventReport(b.id, days);
  const rows = useMemo(() => daily(report.daily, days), [report.daily, days]);
  const premium = b.plan === "premium";
  const csv = () => {
    const head = "data,visualizacoes,whatsapp,telefone,site,instagram\n";
    const body = premium ? rows.map((r) => [r.key, r.views, r.whatsapp, r.phone, r.website, r.instagram].join(",")).join("\n")
      : `total,${count(report, "view")},${count(report, "whatsapp")},${count(report, "phone")},${count(report, "website")},${count(report, "instagram")}`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([head + body], { type: "text/csv" }));
    a.download = `relatorio-${b.slug}-${days}d.csv`; a.click();
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {[7, 30, 90].map((d) => <Button key={d} size="sm" variant={days === d ? "default" : "outline"} onClick={() => setDays(d)}>{d} dias</Button>)}
        <Button size="sm" variant="outline" className="ml-auto" onClick={csv}><Download /> Exportar CSV</Button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[["Visualizações", "view"], ["WhatsApp", "whatsapp"], ["Telefone", "phone"], ["Site", "website"], ["Instagram", "instagram"]].map(([l, k]) => (
          <div key={k} className="rounded-2xl bg-card p-4 shadow-sm"><p className="font-display text-2xl font-bold text-primary">{count(report, k)}</p><p className="text-sm text-muted-foreground">{l}</p></div>
        ))}
      </div>
      <div className="relative rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Detalhamento diário</h2>
        <div className={premium ? "" : "pointer-events-none select-none blur-sm"} aria-hidden={!premium}>
          <div className="h-64"><ResponsiveContainer><BarChart data={rows}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="d" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} width={28} /><Tooltip /><Bar dataKey="views" name="Visualizações" fill="var(--brand-forest)" /><Bar dataKey="whatsapp" name="WhatsApp" fill="var(--brand-coral)" /></BarChart></ResponsiveContainer></div>
        </div>
        {!premium && <div className="absolute inset-0 grid place-items-center p-4 text-center"><div className="rounded-xl bg-card p-4 shadow"><p className="font-semibold">Detalhamento diário é exclusivo do plano Destaque</p><p className="text-sm text-muted-foreground">Veja a aba "Meu plano".</p></div></div>}
      </div>
    </div>
  );
}

function PlanTab({ b }: { b: B }) {
  const [plan, setPlan] = useState<"destaque" | "premium" | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-5 shadow-sm">
        <p>Plano atual: <strong>{PLANS.find((p) => p.id === b.plan)?.name}</strong></p>
        {b.plan === "gratuito" && <Button variant="accent" onClick={() => setPlan("destaque")}>Quero ser destaque</Button>}
      </div>
      <PlansGrid current={b.plan} onInterest={setPlan} />
      <InterestDialog plan={plan} onClose={() => setPlan(null)} businessId={b.id} />
    </div>
  );
}
