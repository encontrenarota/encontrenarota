import { useState, type FormEvent } from "react";
import { CATEGORIES, CITIES, DAYS, PAYMENTS } from "@/lib/constants";
import { useSubs } from "@/lib/queries";
import { maskPhone, onlyDigits, type Hours } from "@/lib/business";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";

export type BusinessFormValues = {
  name: string; category: string; subcategory: string; description: string; city: string; address: string;
  maps_url: string; lat: string; lng: string; whatsapp: string; phone: string; email: string; website: string;
  instagram: string; price_range: string; payments: string[]; google_reviews_url: string; hours: Hours;
};

export const emptyForm: BusinessFormValues = {
  name: "", category: "", subcategory: "", description: "", city: "", address: "", maps_url: "", lat: "", lng: "",
  whatsapp: "", phone: "", email: "", website: "", instagram: "", price_range: "", payments: [], google_reviews_url: "", hours: {},
};

export function toRow(v: BusinessFormValues) {
  const n = (s: string) => (s.trim() ? s.trim() : null);
  const num = (s: string) => (s.trim() && !isNaN(Number(s)) ? Number(s) : null);
  return {
    name: v.name.trim(), category: v.category, subcategory: n(v.subcategory),
    description: n(v.description), city: v.city, address: n(v.address), maps_url: n(v.maps_url), lat: num(v.lat), lng: num(v.lng),
    whatsapp: onlyDigits(v.whatsapp) || null, phone: onlyDigits(v.phone) || null, email: n(v.email), website: n(v.website),
    instagram: n(v.instagram.replace(/^@/, "")), price_range: v.price_range || null, payments: v.payments,
    google_reviews_url: n(v.google_reviews_url), hours: v.hours,
  };
}

const sel = "h-11 w-full rounded-xl border border-input bg-card px-3";

export function BasicFields({ v, set }: { v: BusinessFormValues; set: (p: Partial<BusinessFormValues>) => void }) {
  const SUBCATEGORIES = useSubs();
  return (
    <>
      <div><Label htmlFor="b-name">Nome do negócio *</Label><Input id="b-name" className="h-11" value={v.name} onChange={(e) => set({ name: e.target.value })} maxLength={120} required /></div>
      <div>
        <Label htmlFor="b-cat">Categoria *</Label>
        <select id="b-cat" className={sel} value={v.category} onChange={(e) => set({ category: e.target.value, subcategory: "" })} required>
          <option value="">Selecione</option>
          {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.pt}</option>)}
        </select>
      </div>
      {SUBCATEGORIES[v.category] && (
        <div>
          <Label htmlFor="b-sub">Subcategoria</Label>
          <select id="b-sub" className={sel} value={v.subcategory} onChange={(e) => set({ subcategory: e.target.value })}>
            <option value="">Selecione</option>
            {SUBCATEGORIES[v.category].map((s) => <option key={s.slug} value={s.slug}>{s.pt}</option>)}
          </select>
        </div>
      )}
      <div>
        <Label htmlFor="b-city">Cidade *</Label>
        <select id="b-city" className={sel} value={v.city} onChange={(e) => set({ city: e.target.value })} required>
          <option value="">Selecione</option>
          {CITIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div><Label htmlFor="b-wpp">WhatsApp (com DDD) *</Label><Input id="b-wpp" inputMode="tel" className="h-11" placeholder="(82) 99999-9999" value={v.whatsapp} onChange={(e) => set({ whatsapp: maskPhone(e.target.value) })} required /></div>
    </>
  );
}

export function BusinessForm({ initial, onSubmit, saving }: { initial: BusinessFormValues; onSubmit: (v: BusinessFormValues) => void; saving: boolean }) {
  const [v, setV] = useState(initial);
  const set = (p: Partial<BusinessFormValues>) => setV((o) => ({ ...o, ...p }));
  const setDay = (id: string, patch: Record<string, unknown>) => {
    const h = { ...(v.hours as Record<string, object>) };
    delete h.all;
    // expand "all" into individual days on first edit
    if ((v.hours as Record<string, object>).all) for (const d of DAYS) h[d.id] = h[d.id] ?? { ...(v.hours as Record<string, object>).all };
    h[id] = { ...(h[id] ?? {}), ...patch };
    set({ hours: h as Hours });
  };
  const day = (id: string) => ((v.hours as Record<string, { open?: string; close?: string; closed?: boolean; allDay?: boolean; periods?: { open: string; close: string }[] }>)[id] ?? v.hours.all ?? {});
  const periodsFor = (h: ReturnType<typeof day>) => h.periods ?? (h.open && h.close ? [{ open: h.open, close: h.close }] : [{ open: "", close: "" }]);
  const setPeriods = (id: string, periods: { open: string; close: string }[]) => setDay(id, { periods, open: undefined, close: undefined, closed: false, allDay: false });
  const copyDayToAll = (sourceId: string) => {
    const source = day(sourceId);
    const next: Record<string, object> = {};
    for (const d of DAYS) next[d.id] = { ...source, periods: source.periods ? source.periods.map((p) => ({ ...p })) : undefined };
    set({ hours: next as Hours });
  };
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit(v); };

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="grid gap-4 rounded-2xl bg-card p-5 shadow-sm sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">Informações principais</h2>
        <BasicFields v={v} set={set} />
        <div className="sm:col-span-2">
          <Label htmlFor="b-desc">Descrição ({v.description.length}/600)</Label>
          <Textarea id="b-desc" rows={4} maxLength={600} value={v.description} onChange={(e) => set({ description: e.target.value })} />
        </div>
        <p className="text-xs text-muted-foreground sm:col-span-2">Alterar nome, categoria ou descrição envia o negócio para nova análise.</p>
      </section>

      <section className="grid gap-4 rounded-2xl bg-card p-5 shadow-sm sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">Contato e localização</h2>
        <div><Label htmlFor="b-phone">Telefone</Label><Input id="b-phone" inputMode="tel" className="h-11" value={v.phone} onChange={(e) => set({ phone: maskPhone(e.target.value) })} /></div>
        <div><Label htmlFor="b-email">E-mail</Label><Input id="b-email" type="email" className="h-11" value={v.email} onChange={(e) => set({ email: e.target.value })} /></div>
        <div><Label htmlFor="b-site">Site</Label><Input id="b-site" className="h-11" value={v.website} onChange={(e) => set({ website: e.target.value })} placeholder="https://" /></div>
        <div><Label htmlFor="b-ig">Instagram</Label><Input id="b-ig" className="h-11" value={v.instagram} onChange={(e) => set({ instagram: e.target.value })} placeholder="@seunegocio" /></div>
        <div className="sm:col-span-2"><Label htmlFor="b-addr">Endereço</Label><Input id="b-addr" className="h-11" value={v.address} onChange={(e) => set({ address: e.target.value })} /></div>
        <div className="sm:col-span-2"><Label htmlFor="b-maps">Link do Google Maps</Label><Input id="b-maps" className="h-11" value={v.maps_url} onChange={(e) => set({ maps_url: e.target.value })} /></div>
        <div><Label htmlFor="b-lat">Latitude</Label><Input id="b-lat" inputMode="decimal" className="h-11" value={v.lat} onChange={(e) => set({ lat: e.target.value })} placeholder="-9.2655" /></div>
        <div><Label htmlFor="b-lng">Longitude</Label><Input id="b-lng" inputMode="decimal" className="h-11" value={v.lng} onChange={(e) => set({ lng: e.target.value })} placeholder="-35.3720" /></div>
        <div className="sm:col-span-2"><Label htmlFor="b-greviews">Link das avaliações no Google</Label><Input id="b-greviews" className="h-11" value={v.google_reviews_url} onChange={(e) => set({ google_reviews_url: e.target.value })} /></div>
      </section>

      <section className="space-y-4 rounded-2xl bg-card p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Formas de pagamento</h2>
        <div className="flex flex-wrap gap-4">
          {PAYMENTS.map((p) => (
            <label key={p.id} className="flex min-h-11 items-center gap-2">
              <input type="checkbox" className="size-5" checked={v.payments.includes(p.id)} onChange={(e) => set({ payments: e.target.checked ? [...v.payments, p.id] : v.payments.filter((x) => x !== p.id) })} />
              {p.pt}
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl bg-card p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold">Horário de funcionamento</h2>
          <p className="text-sm text-muted-foreground">Adicione mais de um período por dia. Ideal para intervalos de almoço e pausas.</p>
        </div>
        {[...DAYS.slice(1), DAYS[0]].map((d) => {
          const h = day(d.id);
          const periods = periodsFor(h);
          return (
            <div key={d.id} className="space-y-2 border-b pb-3 last:border-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{d.pt}</span>
                <div className="flex flex-wrap gap-3 text-sm">
                  <label className="flex min-h-10 items-center gap-1.5"><input type="checkbox" className="size-5" checked={!!h.closed} onChange={(e) => setDay(d.id, { closed: e.target.checked, allDay: false, periods: [] })} />Fechado</label>
                  <label className="flex min-h-10 items-center gap-1.5"><input type="checkbox" className="size-5" checked={!!h.allDay} onChange={(e) => setDay(d.id, { allDay: e.target.checked, closed: false, periods: [] })} />24 horas</label>
                </div>
              </div>
              {!h.closed && !h.allDay && (
                <div className="space-y-2">
                  {periods.map((period, index) => (
                    <div key={index} className="flex flex-wrap items-center gap-2">
                      <Input type="time" aria-label={`${d.pt}, início do período ${index + 1}`} className="h-11 w-32" value={period.open} onChange={(e) => setPeriods(d.id, periods.map((p, i) => i === index ? { ...p, open: e.target.value } : p))} />
                      <span className="text-sm text-muted-foreground">até</span>
                      <Input type="time" aria-label={`${d.pt}, fim do período ${index + 1}`} className="h-11 w-32" value={period.close} onChange={(e) => setPeriods(d.id, periods.map((p, i) => i === index ? { ...p, close: e.target.value } : p))} />
                      {periods.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => setPeriods(d.id, periods.filter((_, i) => i !== index))}>Remover</Button>}
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setPeriods(d.id, [...periods, { open: "", close: "" }])}>+ Adicionar período</Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => copyDayToAll(d.id)}>Copiar para todos os dias</Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>

      <Button type="submit" variant="accent" size="lg" className="w-full sm:w-auto" disabled={saving}>{saving ? "Salvando..." : "Salvar alterações"}</Button>
    </form>
  );
}
