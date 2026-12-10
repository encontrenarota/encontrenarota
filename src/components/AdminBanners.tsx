import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { CalendarDays, CheckCircle2, MessageSquare, Pencil, Pause, Play, Plus, Trash2, Upload, X } from "lucide-react";

type Banner = Tables<"commercial_banners">;
type BannerForm = {
  title: string;
  description: string;
  category: string;
  target_url: string;
  whatsapp: string;
  starts_at: string;
  expires_at: string;
  amount: string;
  image_url: string;
  storage_path: string | null;
  mobile_image_url: string;
  mobile_storage_path: string | null;
};
const today = () => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Maceio", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return value("year") + "-" + value("month") + "-" + value("day");
};
const datePlus30 = () => {
  const [year, month, day] = today().split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 30)).toISOString().slice(0, 10);
};
const emptyForm = (): BannerForm => ({
  title: "", description: "", category: "hospedagem", target_url: "/planos", whatsapp: "",
  starts_at: today(), expires_at: datePlus30(), amount: "",
  image_url: "", storage_path: null, mobile_image_url: "", mobile_storage_path: null,
});
const field = "h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const label = "mb-1.5 block text-sm font-medium";

function validTarget(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function statusText(banner: Banner) {
  if (banner.expires_at < today() || banner.status === "expired") return "Vencido";
  if (banner.status === "active" && banner.starts_at > today()) return "Agendado";
  return ({ pending: "Aguardando pagamento", active: "Publicado", paused: "Pausado" } as Record<string, string>)[banner.status] ?? banner.status;
}

export function AdminBanners() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<BannerForm>(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const [mobileFile, setMobileFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["me", "admin", "commercial-banners"],
    queryFn: async () => {
      const { data, error } = await supabase.from("commercial_banners").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const reset = () => {
    setEditing(null);
    setForm(emptyForm());
    setFile(null);
    setMobileFile(null);
    setShowForm(false);
  };
  const startNew = () => {
    setEditing(null);
    setForm(emptyForm());
    setFile(null);
    setMobileFile(null);
    setShowForm(true);
  };
  const startEdit = (banner: Banner) => {
    setEditing(banner.id);
    setForm({
      title: banner.title, description: banner.description ?? "", category: banner.category,
      target_url: banner.target_url, whatsapp: banner.whatsapp ?? "",
      starts_at: banner.starts_at, expires_at: banner.expires_at,
      amount: banner.amount === null ? "" : String(banner.amount),
      image_url: banner.image_url, storage_path: banner.storage_path,
      mobile_image_url: banner.mobile_image_url ?? "", mobile_storage_path: banner.mobile_storage_path ?? null,
    });
    setFile(null);
    setMobileFile(null);
    setShowForm(true);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title.trim()) return toast.error("Informe o título do banner.");
    if (!validTarget(form.target_url.trim())) return toast.error("Informe um link válido (https:// ou um caminho interno iniciado por /).");
    if (!form.starts_at || !form.expires_at || form.expires_at < form.starts_at) return toast.error("A data final precisa ser igual ou posterior à data inicial.");
    if (form.amount && (!Number.isFinite(Number(form.amount)) || Number(form.amount) < 0)) return toast.error("Informe um valor de publicidade válido.");
    if (!file && !form.image_url) return toast.error("Selecione a imagem para desktop.");
    for (const selected of [file, mobileFile]) {
      if (selected && (!["image/jpeg", "image/png", "image/webp"].includes(selected.type) || selected.size > 5 * 1024 * 1024)) return toast.error("Use imagens JPG, PNG ou WebP de até 5 MB cada.");
    }

    setSaving(true);
    let uploadedPath: string | null = null;
    let uploadedMobilePath: string | null = null;
    try {
      let imageUrl = form.image_url;
      let storagePath = form.storage_path;
      let mobileImageUrl = form.mobile_image_url;
      let mobileStoragePath = form.mobile_storage_path;
      const bucket = supabase.storage.from("commercial-banners");
      if (file) {
        const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        uploadedPath = `${crypto.randomUUID()}.${extension}`;
        const upload = await bucket.upload(uploadedPath, file, { contentType: file.type, upsert: false });
        if (upload.error) throw upload.error;
        const publicResult = bucket.getPublicUrl(uploadedPath);
        imageUrl = publicResult.data.publicUrl;
        storagePath = uploadedPath;
      }
      if (mobileFile) {
        const extension = mobileFile.type === "image/png" ? "png" : mobileFile.type === "image/webp" ? "webp" : "jpg";
        uploadedMobilePath = `${crypto.randomUUID()}-mobile.${extension}`;
        const upload = await bucket.upload(uploadedMobilePath, mobileFile, { contentType: mobileFile.type, upsert: false });
        if (upload.error) throw upload.error;
        mobileImageUrl = bucket.getPublicUrl(uploadedMobilePath).data.publicUrl;
        mobileStoragePath = uploadedMobilePath;
      }
      const convertingDemo = !!editing && data.some((banner) => banner.id === editing && banner.is_demo);
      const payload = {
        ...(convertingDemo ? { status: "pending", paid_at: null } : {}),
        title: form.title.trim(), description: form.description.trim() || null,
        category: form.category, target_url: form.target_url.trim(), whatsapp: form.whatsapp.trim() || null,
        starts_at: form.starts_at, expires_at: form.expires_at,
        amount: form.amount ? Number(form.amount) : null,
        image_url: imageUrl, storage_path: storagePath,
        mobile_image_url: mobileImageUrl || null, mobile_storage_path: mobileStoragePath, is_demo: false, updated_at: new Date().toISOString(),
      };
      const result = editing
        ? await supabase.from("commercial_banners").update(payload satisfies TablesUpdate<"commercial_banners">).eq("id", editing)
        : await supabase.from("commercial_banners").insert({ ...payload, status: "pending", is_demo: false } satisfies TablesInsert<"commercial_banners">);
      if (result.error) throw result.error;
      const oldPaths = [file ? form.storage_path : null, mobileFile ? form.mobile_storage_path : null].filter((path): path is string => !!path);
      if (oldPaths.length) await bucket.remove(oldPaths);
      await qc.invalidateQueries({ queryKey: ["me", "admin", "commercial-banners"] });
      await qc.invalidateQueries({ queryKey: ["public-commercial-banners"] });
      toast.success(editing ? "Banner atualizado." : "Banner cadastrado. Ative-o quando desejar; o pagamento é controlado separadamente.");
      reset();
    } catch (error) {
      const failedPaths = [uploadedPath, uploadedMobilePath].filter((path): path is string => !!path);
      if (failedPaths.length) await supabase.storage.from("commercial-banners").remove(failedPaths);
      const message = error instanceof Error ? error.message : "";
      const lowerMessage = message.toLowerCase();
      if (lowerMessage.includes("bucket") || lowerMessage.includes("commercial_banners") || lowerMessage.includes("not found") || lowerMessage.includes("does not exist")) {
        toast.error("O banco ainda não está preparado para banners. A tabela commercial_banners e o armazenamento commercial-banners precisam ser criados pela migração 0008.");
      } else {
        toast.error(message || "Não foi possível salvar o banner. Confira os dados e tente novamente.");
      }
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (banner: Banner, status: "active" | "paused") => {
    if (status === "active" && banner.expires_at < today()) {
      return toast.error("Edite o banner e informe um novo vencimento antes de ativá-lo.");
    }
    const { error } = await supabase.from("commercial_banners").update({ status, updated_at: new Date().toISOString() }).eq("id", banner.id);
    if (error) return toast.error("Não foi possível alterar a situação.");
    toast.success(status === "active" ? "Banner ativado e publicado." : "Banner desativado.");
    await qc.invalidateQueries({ queryKey: ["me", "admin", "commercial-banners"] });
    await qc.invalidateQueries({ queryKey: ["public-commercial-banners"] });
  };

  const confirmPayment = async (banner: Banner) => {
    if (banner.expires_at < today()) return toast.error("Edite o banner e informe um novo vencimento antes de confirmar a renovação.");
    const { error } = await supabase.from("commercial_banners").update({
      paid_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    }).eq("id", banner.id);
    if (error) return toast.error("Não foi possível confirmar o pagamento.");
    toast.success("Pagamento registrado.");
    await qc.invalidateQueries({ queryKey: ["me", "admin", "commercial-banners"] });
    await qc.invalidateQueries({ queryKey: ["public-commercial-banners"] });
  };

  const openWhatsApp = (banner: Banner, confirmation = false) => {
    const number = (banner.whatsapp ?? "").replace(/\D/g, "");
    if (!number) return toast.error("Cadastre o WhatsApp do anunciante para abrir a conversa.");
    const expiry = new Date(banner.expires_at + "T12:00:00").toLocaleDateString("pt-BR");
    const amount = banner.amount === null ? "" : " Valor combinado: " + Number(banner.amount).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) + ".";
    const message = confirmation
      ? (banner.paid_at ? "🎉 Pagamento confirmado – Encontre na Rota!\n\nOlá! Confirmamos o recebimento do pagamento da sua publicidade.\n\n" : "🎉 Seu banner foi ativado – Encontre na Rota!\n\nOlá! Seu banner já está publicado na página inicial.\n\n") + "📣 Anúncio: " + banner.title + "\n📅 Veiculação até: " + expiry + "\n✅ Status: banner ativo na página inicial.\n\nAgradecemos pela parceria!\nEncontre na Rota."
      : "Olá! Tudo bem? Estou entrando em contato sobre a publicidade \"" + banner.title + "\" no Encontre na Rota.\n\nO período atual vai até " + expiry + "." + amount + "\n\nGostaria de renovar ou confirmar a veiculação? Posso encaminhar os dados para pagamento via Pix.";
    window.open("https://wa.me/" + (number.startsWith("55") ? number : "55" + number) + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  };

  const remove = async (banner: Banner) => {
    if (!confirm("Excluir este banner? Essa ação não poderá ser desfeita.")) return;
    const { error } = await supabase.from("commercial_banners").delete().eq("id", banner.id);
    if (error) return toast.error("Não foi possível excluir o banner.");
    if (banner.storage_path) await supabase.storage.from("commercial-banners").remove([banner.storage_path]);
    toast.success("Banner excluído.");
    await qc.invalidateQueries({ queryKey: ["me", "admin", "commercial-banners"] });
    await qc.invalidateQueries({ queryKey: ["public-commercial-banners"] });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0"><h3 className="font-semibold">Publicidade na página inicial</h3><p className="mt-1 text-sm text-muted-foreground">Cadastre banners e controle manualmente a publicação, o pagamento e o vencimento. Os banners aparecem em ordem aleatória.</p></div>
        <Button onClick={startNew} className="w-full shrink-0 sm:w-auto"><Plus className="mr-2 h-4 w-4" /> Adicionar banner</Button>
      </div>

{showForm && !editing && (
                <form onSubmit={save} className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{editing ? "Editar banner" : "Novo banner comercial"}</h3><Button type="button" variant="ghost" size="icon" onClick={reset} aria-label="Fechar formulário"><X className="h-4 w-4" /></Button></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                            <label className="sm:col-span-2"><span className={label}>Título do anúncio *</span><input className={field} maxLength={90} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex.: Sua hospedagem em destaque" /></label>
                            <label className="sm:col-span-2"><span className={label}>Texto curto</span><textarea className="min-h-20 w-full rounded-xl border border-input bg-background p-3 text-sm" maxLength={180} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Uma frase para acompanhar a imagem." /></label>
                            <label><span className={label}>Categoria *</span><select className={field} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="hospedagem">Hotéis e pousadas</option><option value="imoveis">Imóveis à venda</option><option value="temporada">Casas de temporada</option><option value="outros">Outras oportunidades</option></select></label>
                            <label><span className={label}>Link de destino *</span><input className={field} required value={form.target_url} onChange={(e) => setForm({ ...form, target_url: e.target.value })} placeholder="https://... ou /caminho-interno" /><span className="mt-1 block text-xs text-muted-foreground">Pode ser uma página do site, imóvel, estabelecimento ou WhatsApp.</span></label>
                            <label><span className={label}>WhatsApp do anunciante</span><input className={field} type="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="(82) 99999-9999" /><span className="mt-1 block text-xs text-muted-foreground">Usado para cobrança e confirmação manual.</span></label>
                            <label><span className={label}>Valor combinado (R$)</span><input className={field} type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Ex.: 150,00" /></label>
                            <label><span className={label}>Início da veiculação *</span><input className={field} type="date" required value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></label>
                            <label><span className={label}>Vencimento *</span><input className={field} type="date" min={form.starts_at} required value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} /></label>
                            <div className="sm:col-span-2 space-y-2">
                              <span className={label}>Imagem para desktop * (970 × 250 px · JPG, PNG ou WebP · até 5 MB)</span>
                              {(file || form.image_url) && <img src={file ? URL.createObjectURL(file) : form.image_url} alt="Prévia desktop" className="h-28 w-full rounded-xl object-cover sm:h-36" />}
                              <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-muted/30 px-3 py-3 text-center text-sm hover:bg-muted/60">
                                <Upload className="h-4 w-4" /> {file ? file.name : form.image_url ? "Trocar imagem desktop" : "Selecionar imagem desktop"}
                                <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                              </label>
                              <div className="mt-4 space-y-2">
                                <span className={label}>Imagem para mobile (320 × 100 px · opcional)</span>
                                {(mobileFile || form.mobile_image_url) && <img src={mobileFile ? URL.createObjectURL(mobileFile) : form.mobile_image_url} alt="Prévia mobile" className="h-24 w-full rounded-xl object-cover" />}
                                <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-muted/30 px-3 py-3 text-center text-sm hover:bg-muted/60">
                                  <Upload className="h-4 w-4" /> {mobileFile ? mobileFile.name : form.mobile_image_url ? "Trocar imagem mobile" : "Selecionar imagem mobile"}
                                  <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setMobileFile(e.target.files?.[0] ?? null)} />
                                </label>
                                <p className="text-xs text-muted-foreground">Se não enviar uma imagem mobile, a imagem desktop será usada no celular. Arquivos JPG, PNG ou WebP de até 5 MB cada.</p>
                              </div>
                            </div>
                  </div>
                  <div className="flex flex-col-reverse gap-2 border-t pt-3 sm:flex-row sm:justify-end">
                            <Button type="button" variant="outline" onClick={reset}>Cancelar</Button>
                            <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar banner"}</Button>
                  </div>
                  {!editing && <p className="text-xs text-muted-foreground">O novo banner começa desativado. Você pode ativá-lo mesmo sem pagamento, se for uma cortesia.</p>}
                </form>
              )}

      {isLoading ? <p className="py-6 text-center text-sm text-muted-foreground">Carregando banners...</p> : error ? <p className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">Não foi possível carregar os banners. Verifique se a migração 0008 foi aplicada no Supabase.</p> : data.length === 0 ? <div className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">Nenhum banner cadastrado. Use “Adicionar banner” para criar o primeiro.</div> : (
        <div className="grid gap-3">
          {data.map((banner) => (
            <div key={banner.id} className="space-y-3">
            <article className="overflow-hidden rounded-2xl border bg-card">
              <div className="grid min-w-0 sm:grid-cols-[190px_1fr]">
                <img src={banner.image_url} alt={banner.title} className="h-32 w-full object-cover sm:h-full sm:min-h-40" loading="lazy" />
                <div className="min-w-0 space-y-3 p-3 sm:p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{banner.category}</span>{banner.is_demo && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">Exemplo</span>}</div><h4 className="mt-1 break-words font-semibold">{banner.title}</h4>{banner.description && <p className="mt-1 text-sm text-muted-foreground">{banner.description}</p>}</div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${banner.status === "active" && banner.starts_at <= today() && banner.expires_at >= today() ? "bg-emerald-100 text-emerald-800" : banner.status === "paused" ? "bg-amber-100 text-amber-800" : "bg-muted text-muted-foreground"}`}>{statusText(banner)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground sm:grid-cols-4">
                    <span><CalendarDays className="mr-1 inline h-3.5 w-3.5" /> Início: {new Date(banner.starts_at + "T12:00:00").toLocaleDateString("pt-BR")}</span>
                    <span><CalendarDays className="mr-1 inline h-3.5 w-3.5" /> Vence: {new Date(banner.expires_at + "T12:00:00").toLocaleDateString("pt-BR")}</span>
                    <span>Valor: {banner.amount === null ? "Não informado" : Number(banner.amount).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
                    <span>Pagamento: {banner.paid_at ? new Date(banner.paid_at).toLocaleDateString("pt-BR") : "Não confirmado"}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Button size="sm" variant="outline" onClick={() => startEdit(banner)}><Pencil className="mr-1 h-3.5 w-3.5" /> Editar</Button>
                    {banner.status === "active" && banner.expires_at >= today() ? <Button size="sm" variant="outline" onClick={() => updateStatus(banner, "paused")}><Pause className="mr-1 h-3.5 w-3.5" /> Desativar</Button> : banner.expires_at >= today() ? <Button size="sm" variant="accent" onClick={() => updateStatus(banner, "active")}><Play className="mr-1 h-3.5 w-3.5" /> Ativar</Button> : <Button size="sm" variant="outline" disabled>Vencido</Button>}
                    <Button size="sm" variant="outline" onClick={() => confirmPayment(banner)}><CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Confirmar pagamento</Button>
                    {banner.whatsapp && <Button size="sm" variant="outline" onClick={() => openWhatsApp(banner)}><MessageSquare className="mr-1 h-3.5 w-3.5" /> Cobrar pelo WhatsApp</Button>}
                    {banner.status === "active" && banner.whatsapp && <Button size="sm" variant="outline" onClick={() => openWhatsApp(banner, true)}><CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Avisar anunciante</Button>}
                    <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => remove(banner)}><Trash2 className="mr-1 h-3.5 w-3.5" /> Excluir</Button>
                  </div>
                </div>
              </div>
            </article>
              {showForm && editing === banner.id && (
                <form onSubmit={save} className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{editing ? "Editar banner" : "Novo banner comercial"}</h3><Button type="button" variant="ghost" size="icon" onClick={reset} aria-label="Fechar formulário"><X className="h-4 w-4" /></Button></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                            <label className="sm:col-span-2"><span className={label}>Título do anúncio *</span><input className={field} maxLength={90} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex.: Sua hospedagem em destaque" /></label>
                            <label className="sm:col-span-2"><span className={label}>Texto curto</span><textarea className="min-h-20 w-full rounded-xl border border-input bg-background p-3 text-sm" maxLength={180} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Uma frase para acompanhar a imagem." /></label>
                            <label><span className={label}>Categoria *</span><select className={field} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="hospedagem">Hotéis e pousadas</option><option value="imoveis">Imóveis à venda</option><option value="temporada">Casas de temporada</option><option value="outros">Outras oportunidades</option></select></label>
                            <label><span className={label}>Link de destino *</span><input className={field} required value={form.target_url} onChange={(e) => setForm({ ...form, target_url: e.target.value })} placeholder="https://... ou /caminho-interno" /><span className="mt-1 block text-xs text-muted-foreground">Pode ser uma página do site, imóvel, estabelecimento ou WhatsApp.</span></label>
                            <label><span className={label}>WhatsApp do anunciante</span><input className={field} type="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="(82) 99999-9999" /><span className="mt-1 block text-xs text-muted-foreground">Usado para cobrança e confirmação manual.</span></label>
                            <label><span className={label}>Valor combinado (R$)</span><input className={field} type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Ex.: 150,00" /></label>
                            <label><span className={label}>Início da veiculação *</span><input className={field} type="date" required value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></label>
                            <label><span className={label}>Vencimento *</span><input className={field} type="date" min={form.starts_at} required value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} /></label>
                            <div className="sm:col-span-2 space-y-2">
                              <span className={label}>Imagem para desktop * (970 × 250 px · JPG, PNG ou WebP · até 5 MB)</span>
                              {(file || form.image_url) && <img src={file ? URL.createObjectURL(file) : form.image_url} alt="Prévia desktop" className="h-28 w-full rounded-xl object-cover sm:h-36" />}
                              <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-muted/30 px-3 py-3 text-center text-sm hover:bg-muted/60">
                                <Upload className="h-4 w-4" /> {file ? file.name : form.image_url ? "Trocar imagem desktop" : "Selecionar imagem desktop"}
                                <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                              </label>
                              <div className="mt-4 space-y-2">
                                <span className={label}>Imagem para mobile (320 × 100 px · opcional)</span>
                                {(mobileFile || form.mobile_image_url) && <img src={mobileFile ? URL.createObjectURL(mobileFile) : form.mobile_image_url} alt="Prévia mobile" className="h-24 w-full rounded-xl object-cover" />}
                                <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-muted/30 px-3 py-3 text-center text-sm hover:bg-muted/60">
                                  <Upload className="h-4 w-4" /> {mobileFile ? mobileFile.name : form.mobile_image_url ? "Trocar imagem mobile" : "Selecionar imagem mobile"}
                                  <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setMobileFile(e.target.files?.[0] ?? null)} />
                                </label>
                                <p className="text-xs text-muted-foreground">Se não enviar uma imagem mobile, a imagem desktop será usada no celular. Arquivos JPG, PNG ou WebP de até 5 MB cada.</p>
                              </div>
                            </div>
                  </div>
                  <div className="flex flex-col-reverse gap-2 border-t pt-3 sm:flex-row sm:justify-end">
                            <Button type="button" variant="outline" onClick={reset}>Cancelar</Button>
                            <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar banner"}</Button>
                  </div>
                  {!editing && <p className="text-xs text-muted-foreground">O novo banner começa desativado. Você pode ativá-lo mesmo sem pagamento, se for uma cortesia.</p>}
                </form>
              )}
          </div>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">Banners ativados e dentro do período de veiculação aparecem na página inicial, mesmo quando são cortesia. O registro de pagamento é independente da ativação. O vencimento é conferido na exibição e também por rotina diária do banco.</p>
    </div>
  );
}
