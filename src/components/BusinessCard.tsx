import { Link } from "@tanstack/react-router";
import { MapPin, Star, MessageCircle, BadgeCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Business } from "@/lib/business";
import { formatRating, mainPhoto, whatsappLink } from "@/lib/business";
import { getCategory, getCity } from "@/lib/constants";
import { CategoryIcon } from "./CategoryIcon";
import { Button } from "./ui/button";
import { useT } from "@/lib/i18n";
import { logEvent } from "@/lib/queries";

export function Badge({ tone, children }: { tone: "sun" | "primary" | "card"; children: ReactNode }) {
  const cls = tone === "sun" ? "bg-sun text-sun-foreground" : tone === "primary" ? "bg-primary text-primary-foreground" : "bg-card/95 text-foreground";
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{children}</span>;
}

export function RatingLabel({ b }: { b: Pick<Business, "rating" | "reviewCount"> }) {
  const { t } = useT();
  if (!b.reviewCount) return <Badge tone="sun">{t("new")}</Badge>;
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold">
      {formatRating(b.rating)} <Star className="size-4 fill-sun text-sun" aria-hidden />
      <span className="font-normal text-muted-foreground">({b.reviewCount} {b.reviewCount === 1 ? "avaliação" : "avaliações"})</span>
    </span>
  );
}

export function BusinessCard({ b }: { b: Business }) {
  const { t, lang } = useT();
  const cat = getCategory(b.category);
  const city = getCity(b.city);
  const photo = mainPhoto(b);
  const [broken, setBroken] = useState(false);
  return (
    <article className="card-lift flex h-full flex-col overflow-hidden rounded-2xl bg-card">
      <div className="relative aspect-video bg-muted">
        {photo && !broken ? (
          <img src={photo} alt={`Foto de ${b.name}`} loading="lazy" onError={() => setBroken(true)} className="absolute inset-0 h-full w-full object-cover object-center" />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-secondary">
            <CategoryIcon slug={b.category} size="lg" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge tone="card">{cat ? (lang === "en" ? cat.en : cat.pt) : b.category}</Badge>
          {b.plan !== "gratuito" && <Badge tone="sun">{b.plan === "premium" ? "Destaque" : "Padrão"}</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="flex items-center gap-1.5 truncate text-lg font-semibold">
          <span className="truncate">{b.name}</span>
          {b.verified && <BadgeCheck className="size-5 shrink-0 text-primary" aria-label={t("verified")} />}
        </h3>
        <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">{b.description}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1"><MapPin className="size-4" aria-hidden />{city?.name}</span>
          {b.price_range && <span className="font-medium text-foreground">{"R" + b.price_range}</span>}
        </div>
        <div><RatingLabel b={b} /></div>
        <div className="mt-auto flex gap-2 pt-2">
          <Button asChild variant="accent" className="flex-1">
            <Link to="/negocio/$slug" params={{ slug: b.slug }}>{t("details")}</Link>
          </Button>
          {b.whatsapp && (
            <Button asChild variant="whatsapp" aria-label={`WhatsApp de ${b.name}`}>
              <a href={whatsappLink(b.whatsapp, b.name)} target="_blank" rel="noopener noreferrer" onClick={() => logEvent(b.id, "whatsapp")}>
                <MessageCircle /> <span className="hidden sm:inline">{t("whatsapp")}</span>
              </a>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
