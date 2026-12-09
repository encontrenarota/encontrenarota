import { DAYS } from "./constants";

export type TimePeriod = { open: string; close: string };
export type DayHours = { open?: string; close?: string; periods?: TimePeriod[]; closed?: boolean; allDay?: boolean };
export type Hours = Partial<Record<(typeof DAYS)[number]["id"] | "all", DayHours>>;

export type Business = {
  id: string;
  slug: string;
  name: string;
  category: string;
  subcategory: string | null;
  description: string | null;
  city: string;
  address: string | null;
  maps_url: string | null;
  lat: number | null;
  lng: number | null;
  whatsapp: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  hours: Hours;
  price_range: string | null;
  payments: string[];
  google_reviews_url: string | null;
  plan: "gratuito" | "destaque" | "premium";
  verified: boolean;
  status: string;
  rejection_reason: string | null;
  created_at: string;
  photos: { id: string; url: string; position: number; is_main: boolean }[];
  rating: number;
  reviewCount: number;
};

export function normalize(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function slugify(s: string) {
  return normalize(s).replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80) || "negocio";
}

export function onlyDigits(s: string) {
  return s.replace(/\D/g, "");
}

export function maskPhone(v: string) {
  const d = onlyDigits(v).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function whatsappLink(number: string, businessName: string) {
  const msg = `Olá! Vi o ${businessName} no Encontre na Rota e gostaria de mais informações.`;
  return `https://wa.me/55${onlyDigits(number)}?text=${encodeURIComponent(msg)}`;
}

export function dayHours(hours: Hours, dayId: string): DayHours | undefined {
  return (hours as Record<string, DayHours>)[dayId] ?? hours.all;
}

export function periodsForDay(h?: DayHours): TimePeriod[] {
  if (!h || h.closed || h.allDay) return [];
  if (h.periods) return h.periods.filter((p) => p.open && p.close);
  return h.open && h.close ? [{ open: h.open, close: h.close }] : [];
}

export function isOpenNow(hours: Hours, now = new Date()): boolean | null {
  if (!hours || Object.keys(hours).length === 0) return null;
  // Horário local de Alagoas (UTC-3).
  const local = new Date(now.getTime() - 3 * 3600 * 1000);
  const dayIndex = local.getUTCDay();
  const day = DAYS[dayIndex].id;
  const previousDay = DAYS[(dayIndex + 6) % 7].id;
  const h = dayHours(hours, day);
  if (!h) return null;
  if (h.allDay) return true;
  if (h.closed) {
    // Ainda pode estar dentro de um período noturno iniciado no dia anterior.
    const prev = dayHours(hours, previousDay);
    const minsNow = local.getUTCHours() * 60 + local.getUTCMinutes();
    const overnight = periodsForDay(prev).some((p) => {
      const toM = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
      return toM(p.close) <= toM(p.open) && minsNow < toM(p.close);
    });
    return overnight;
  }
  const mins = local.getUTCHours() * 60 + local.getUTCMinutes();
  const toM = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const todayOpen = periodsForDay(h).some((p) => {
    const o = toM(p.open), c = toM(p.close);
    return c > o ? mins >= o && mins < c : mins >= o;
  });
  if (todayOpen) return true;
  const prev = dayHours(hours, previousDay);
  const prevOvernight = periodsForDay(prev).some((p) => {
    const o = toM(p.open), c = toM(p.close);
    return c <= o && mins < c;
  });
  return prevOvernight;
}

export function formatDayHours(h?: DayHours) {
  if (!h) return "—";
  if (h.closed) return "Fechado";
  if (h.allDay) return "24 horas";
  const periods = periodsForDay(h);
  return periods.length ? periods.map((p) => `${p.open} – ${p.close}`).join(" e ") : "—";
}

export function formatRating(r: number) {
  return r.toFixed(1).replace(".", ",");
}

export function mainPhoto(b: Pick<Business, "photos">) {
  const ps = [...(b.photos ?? [])].sort((x, y) => x.position - y.position);
  return (ps.find((p) => p.is_main) ?? ps[0])?.url;
}

export function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function searchMatches(b: Business, q: string, labels: { cat?: string; sub?: string }) {
  if (!q) return true;
  const hay = normalize([b.name, b.description ?? "", labels.cat ?? "", labels.sub ?? ""].join(" "));
  return normalize(q).split(/\s+/).every((t) => hay.includes(t));
}
