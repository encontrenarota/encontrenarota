import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { z } from "zod";
import { PLANS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { maskPhone, onlyDigits } from "@/lib/business";

export const Route = createFileRoute("/planos")({
  head: () => ({
    meta: [
      { title: "Planos para negócios - Encontre na Rota" },
      { name: "description", content: "Compare os planos Gratuito, Destaque e Premium e apareça para turistas e moradores da Rota dos Milagres." },
      { property: "og:title", content: "Planos - Encontre na Rota" },
      { property: "og:description", content: "Divulgue seu negócio na Rota Ecológica dos Milagres." },
    ],
  }),
  component: Page,
});

const schema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(120),
  email: z.string().trim().email("E-mail inválido").max(200),
  whatsapp: z.string().max(20),
});

export function InterestDialog({ plan, onClose, businessId }: { plan: "destaque" | "premium" | null; onClose: () => void; businessId?: string }) {
  const [form, setForm] = useState({ name: "", email: "", whatsapp: "" });
  const [saving, setSaving] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const p = schema.safeParse(form);
    if (!p.success) return toast.error(p.error.issues[0].message);
    setSaving(true);
    const { error } = await supabase.from("plan_interests").insert({ ...p.data, whatsapp: onlyDigits(p.data.whatsapp) || null, plan: plan!, business_id: businessId ?? null });
    setSaving(false);
    if (error) return toast.error("Não foi possível registrar. Tente novamente.");
    toast.success("Pronto! Avisaremos você assim que o plano for lançado.");
    onClose();
  };
  return (
    <Dialog open={!!plan} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Quero ser avisado — plano {plan === "premium" ? "Premium" : "Destaque"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div><Label htmlFor="i-name">Nome</Label><Input id="i-name" className="h-11" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><Label htmlFor="i-email">E-mail</Label><Input id="i-email" type="email" className="h-11" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
          <div><Label htmlFor="i-wpp">WhatsApp</Label><Input id="i-wpp" inputMode="tel" className="h-11" placeholder="(82) 99999-9999" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: maskPhone(e.target.value) })} /></div>
          <Button type="submit" variant="accent" className="w-full" disabled={saving}>{saving ? "Enviando..." : "Quero ser avisado"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PlansGrid({ current, onInterest }: { current?: string; onInterest: (p: "destaque" | "premium") => void }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {PLANS.map((p) => (
        <div key={p.id} className={`flex flex-col rounded-2xl bg-card p-6 shadow-sm ${p.id === "destaque" ? "ring-2 ring-sun" : ""}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">{p.name}</h2>
            {p.id !== "gratuito" && <span className="rounded-full bg-sun px-2.5 py-1 text-xs font-semibold text-sun-foreground">Em breve</span>}
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-primary">{p.price}</p>
          <ul className="mt-4 flex-1 space-y-2">
            {p.features.map((f) => <li key={f} className="flex gap-2 text-sm"><Check className="size-5 shrink-0 text-primary" />{f}</li>)}
          </ul>
          <div className="mt-6">
            {current === p.id ? (
              <Button variant="secondary" className="w-full" disabled>Seu plano atual</Button>
            ) : p.id === "gratuito" ? (
              current ? null : <Button asChild variant="accent" className="w-full"><Link to="/cadastrar">Cadastrar grátis</Link></Button>
            ) : (
              <Button variant="outline" className="w-full" onClick={() => onInterest(p.id)}>Quero ser avisado</Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function Page() {
  const [plan, setPlan] = useState<"destaque" | "premium" | null>(null);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-center text-3xl font-bold">Planos</h1>
      <p className="mx-auto mt-2 max-w-xl text-center text-muted-foreground">Comece grátis. Quando quiser mais visibilidade, os planos Destaque e Premium colocam seu negócio na vitrine.</p>
      <div className="mt-8"><PlansGrid onInterest={setPlan} /></div>
      <InterestDialog plan={plan} onClose={() => setPlan(null)} />
    </div>
  );
}
