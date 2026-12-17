import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BadgeCheck, MapPin, Phone, Globe, Instagram, Share2, MessageCircle, Star, Clock, Wallet, ExternalLink } from "lucide-react";
import { businessQuery, logEvent, useSubs, findSub } from "@/lib/queries";
import { getRequestOrigin } from "@/lib/origin.functions";
import { dayHours, formatDayHours, formatRating, isOpenNow, mainPhoto, whatsappLink, maskPhone, onlyDigits } from "@/lib/business";
import { DAYS, PAYMENTS, getCategory, getCity } from "@/lib/constants";
import { Badge, RatingLabel } from "@/components/BusinessCard";
import { CategoryIcon } from "@/components/CategoryIcon";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/negocio/$slug")({
  loader: async ({ context, params }) => {
    const [data, origin] = await Promise.all([
      context.queryClient.ensureQueryData(businessQuery(params.slug)),
      getRequestOrigin(),
    ]);
    if (!data) throw notFound();
    return { b: data.business, origin };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Negócio não encontrado - Encontre na Rota" }, { name: "robots", content: "noindex" }] };
    const { b, origin } = loaderData;
    const cat = getCategory(b.category)?.pt ?? "";
    const city = getCity(b.city)?.name ?? "";
    const title = `${b.name} | ${cat} em ${city} - Encontre na Rota`;
    const desc = (b.description ?? `${b.name}, ${cat} em ${city}.`).slice(0, 160);
    const photo = mainPhoto(b);
    const img = photo ? (photo.startsWith("http") ? photo : origin + photo) : undefined;
    const meta = [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "business.business" },
      ...(img ? [{ property: "og:image", content: img }, { name: "twitter:image", content: img }] : []),
    ];
    const ld = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: b.name,
      description: b.description,
      image: img,
      telephone: b.phone ?? b.whatsapp ?? undefined,
      address: { "@type": "PostalAddress", streetAddress: b.address, addressLocality: city, addressRegion: "AL", addressCountry: "BR" },
      ...(b.lat && b.lng ? { geo: { "@type": "GeoCoordinates", latitude: b.lat, longitude: b.lng } } : {}),
      ...(b.reviewCount ? { aggregateRating: { "@type": "AggregateRating", ratingValue: b.rating.toFixed(1), reviewCount: b.reviewCount } } : {}),
      url: `${origin}/negocio/${b.slug}`,
    };
    return { meta, links: [{ rel: "canonical", href: `${origin}/negocio/${b.slug}` }], scripts: [{ type: "application/ld+json", children: JSON.stringify(ld) }] };
  },
  component: Page,
  notFoundComponent: () => (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Negócio não encontrado</h1>
      <p className="mt-2 text-muted-foreground">Ele pode ter sido removido ou ainda está em análise.</p>
      <Button asChild variant="accent" className="mt-6"><Link to="/estabelecimentos">Ver estabelecimentos</Link></Button>
    </div>
  ),
});

function Page() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(businessQuery(slug));
  const { business: b, reviews } = data!;
  const cat = getCategory(b.category);
  const sub = findSub(useSubs(), b.category, b.subcategory);
  const city = getCity(b.city);
  const photos = [...b.photos].sort((x, y) => Number(y.is_main) - Number(x.is_main) || x.position - y.position);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    if (!zoom) return;
    const n = photos.length;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (e.key === "ArrowRight") setActive((a) => (a + 1) % n);
      if (e.key === "ArrowLeft") setActive((a) => (a - 1 + n) % n);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom, photos.length]);
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    setOpen(isOpenNow(b.hours));
    logEvent(b.id, "view");
  }, [b.id, b.hours]);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: b.name, url }); } catch { /* cancelled */ }
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    }
  };

  const mapsUrl = b.maps_url || (b.lat && b.lng ? `https://www.google.com/maps?q=${b.lat},${b.lng}` : b.address ? `https://www.google.com/maps/search/${encodeURIComponent(`${b.address}, ${city?.name}, AL`)}` : null);
  const ig = b.instagram ? `https://instagram.com/${b.instagram.replace(/^@/, "")}` : null;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 lg:pb-12">
      <nav aria-label="Trilha" className="mb-4 text-sm text-muted-foreground">
        <Link to="/estabelecimentos" className="hover:underline">Estabelecimentos</Link> ·{" "}
        {cat && <Link to="/categoria/$categoria" params={{ categoria: cat.slug }} className="hover:underline">{cat.pt}</Link>}
      </nav>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <div className="overflow-hidden rounded-2xl bg-card shadow-sm">
            {/* Foto principal fixa no topo; as miniaturas abaixo apenas trocam a imagem exibida. */}
            <div className="relative aspect-video bg-muted">
              {photos[active] ? (
                <>
                  <button
                    type="button"
                    onClick={() => setZoom(true)}
                    aria-label="Ampliar fotografia"
                    className="absolute inset-0 z-0 cursor-zoom-in"
                  >
                    <img src={photos[active].url} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-xl" />
                    <img src={photos[active].url} alt={`${b.name} — foto ${active + 1}`} className="absolute inset-0 h-full w-full object-contain" />
                  </button>
                  {photos.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Foto anterior"
                        onClick={() => setActive((active - 1 + photos.length) % photos.length)}
                        className="absolute left-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-2xl text-foreground shadow-sm transition hover:bg-background"
                      >‹</button>
                      <button
                        type="button"
                        aria-label="Próxima foto"
                        onClick={() => setActive((active + 1) % photos.length)}
                        className="absolute right-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-2xl text-foreground shadow-sm transition hover:bg-background"
                      >›</button>
                      <span className="absolute bottom-3 right-3 z-10 rounded-full bg-foreground/75 px-3 py-1 text-xs font-semibold text-background">
                        {active + 1} / {photos.length}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <div className="absolute inset-0 grid place-items-center bg-secondary"><CategoryIcon slug={b.category} size="lg" /></div>
              )}
            </div>

            {photos.length > 1 && (
              <div className="scrollbar-none flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain p-2 sm:gap-3 sm:p-3" aria-label="Miniaturas da galeria">
                {photos.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`Mostrar foto ${i + 1} de ${photos.length}`}
                    aria-pressed={i === active}
                    className={`h-16 w-24 shrink-0 snap-start overflow-hidden rounded-lg border-2 transition sm:h-20 sm:w-28 ${i === active ? "border-primary" : "border-transparent opacity-80 hover:opacity-100"}`}
                  >
                    <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setZoom(true)}
                  className="flex h-16 shrink-0 snap-start items-center justify-center rounded-lg border border-border bg-muted px-4 text-sm font-semibold text-foreground hover:bg-secondary sm:h-20"
                >
                  Ver todas
                </button>
              </div>
            )}

            {zoom && photos[active] && (
              <div role="dialog" aria-modal="true" aria-label="Galeria de fotos" className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/95 p-4" onClick={() => setZoom(false)}>
                <img src={photos[active].url} alt={`${b.name} — foto ${active + 1}`} className="max-h-full max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
                <button type="button" onClick={() => setZoom(false)} aria-label="Fechar" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-background/90 text-xl font-bold text-foreground">✕</button>
                {photos.length > 1 && (<>
                  <button type="button" aria-label="Foto anterior" onClick={(e) => { e.stopPropagation(); setActive((active - 1 + photos.length) % photos.length); }} className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-2xl text-foreground">‹</button>
                  <button type="button" aria-label="Próxima foto" onClick={(e) => { e.stopPropagation(); setActive((active + 1) % photos.length); }} className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-2xl text-foreground">›</button>
                  <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-background/90 px-3 py-1 text-sm font-semibold text-foreground">{active + 1} de {photos.length}</span>
                </>)}
              </div>
            )}
          </div>

          <div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="primary">{cat?.pt}{sub ? ` · ${sub.pt}` : ""}</Badge>
              {b.plan === "premium" && <Badge tone="sun">Destaque</Badge>}
              {b.verified && <Badge tone="card"><BadgeCheck className="size-4 text-primary" /> Verificado</Badge>}
            </div>
            <h1 className="mt-3 text-3xl font-bold">{b.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground">
              <span className="inline-flex items-center gap-1"><MapPin className="size-4" />{city?.name}</span>
              <RatingLabel b={b} />
              {open !== null && (
                <span className={`inline-flex items-center gap-1 text-sm font-semibold ${open ? "text-success" : "text-destructive"}`}>
                  <Clock className="size-4" /> {open ? "Aberto agora" : "Fechado agora"}
                </span>
              )}
            </div>
            {b.description && <p className="mt-4 whitespace-pre-line leading-relaxed">{b.description}</p>}
          </div>

          <Reviews businessId={b.id} slug={b.slug} reviews={reviews} googleUrl={b.google_reviews_url} rating={b.rating} count={b.reviewCount} />
        </div>

        <aside className="space-y-4">
          <div className="space-y-3 rounded-2xl bg-card p-5 shadow-sm">
            {b.whatsapp && (
              <Button asChild variant="whatsapp" size="lg" className="hidden w-full lg:inline-flex">
                <a href={whatsappLink(b.whatsapp, b.name)} target="_blank" rel="noopener noreferrer" onClick={() => logEvent(b.id, "whatsapp")}><MessageCircle /> Chamar no WhatsApp</a>
              </Button>
            )}
            {b.phone && (
              <Button asChild variant="outline" className="w-full justify-start">
                <a href={`tel:+55${onlyDigits(b.phone)}`} onClick={() => logEvent(b.id, "phone")}><Phone /> {maskPhone(b.phone)}</a>
              </Button>
            )}
            {b.website && (
              <Button asChild variant="outline" className="w-full justify-start">
                <a href={b.website.startsWith("http") ? b.website : `https://${b.website}`} target="_blank" rel="noopener noreferrer" onClick={() => logEvent(b.id, "website")}><Globe /> Site</a>
              </Button>
            )}
            {ig && (
              <Button asChild variant="outline" className="w-full justify-start">
                <a href={ig} target="_blank" rel="noopener noreferrer" onClick={() => logEvent(b.id, "instagram")}><Instagram /> @{b.instagram!.replace(/^@/, "")}</a>
              </Button>
            )}
            <Button variant="outline" className="w-full justify-start" onClick={share}><Share2 /> Compartilhar</Button>
          </div>

          {(b.address || mapsUrl) && (
            <div className="rounded-2xl bg-card p-5 shadow-sm">
              <h2 className="mb-2 flex items-center gap-2 font-semibold"><MapPin className="size-5 text-primary" /> Endereço</h2>
              {b.address && <p className="text-sm">{b.address}<br />{city?.name} - AL</p>}
              {mapsUrl && <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary hover:underline">Abrir no Google Maps <ExternalLink className="size-4" /></a>}
            </div>
          )}

          {Object.keys(b.hours).length > 0 && (
            <div className="rounded-2xl bg-card p-5 shadow-sm">
              <h2 className="mb-3 flex items-center gap-2 font-semibold"><Clock className="size-5 text-primary" /> Horário de funcionamento</h2>
              <dl className="space-y-1 text-sm">
                {[...DAYS.slice(1), DAYS[0]].map((d) => (
                  <div key={d.id} className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{d.pt}</dt>
                    <dd className="font-medium">{formatDayHours(dayHours(b.hours, d.id))}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {b.payments.length > 0 && (
            <div className="rounded-2xl bg-card p-5 shadow-sm">
              <h2 className="mb-2 flex items-center gap-2 font-semibold"><Wallet className="size-5 text-primary" /> Formas de pagamento</h2>
              <div className="flex flex-wrap gap-2">
                {b.payments.map((p) => <span key={p} className="rounded-full bg-muted px-3 py-1 text-sm">{PAYMENTS.find((x) => x.id === p)?.pt ?? p}</span>)}
              </div>
            </div>
          )}
        </aside>
      </div>

      {b.whatsapp && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card p-3 lg:hidden">
          <Button asChild variant="whatsapp" size="lg" className="w-full">
            <a href={whatsappLink(b.whatsapp, b.name)} target="_blank" rel="noopener noreferrer" onClick={() => logEvent(b.id, "whatsapp")}><MessageCircle /> Chamar no WhatsApp</a>
          </Button>
        </div>
      )}
    </div>
  );
}

type ReviewRow = { id: string; author_name: string; rating: number; comment: string | null; created_at: string; user_id: string; reply: { body: string; updated_at: string } | null };

function Reviews({ businessId, slug, reviews, googleUrl, rating, count }: { businessId: string; slug: string; reviews: ReviewRow[]; googleUrl: string | null; rating: number; count: number }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const mine = user ? reviews.find((r) => r.user_id === user.id) : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const name = (user.user_metadata?.full_name as string) || (user.user_metadata?.name as string) || user.email?.split("@")[0] || "Visitante";
    const { error } = mine
      ? await supabase.from("reviews").update({ rating: stars, comment: comment.trim() || null }).eq("id", mine.id)
      : await supabase.from("reviews").insert({ business_id: businessId, user_id: user.id, author_name: name, rating: stars, comment: comment.trim() || null });
    setSaving(false);
    if (error) {
      toast.error(error.message.includes("row-level") ? "Você não pode avaliar o próprio negócio." : "Não foi possível salvar sua avaliação.");
      return;
    }
    toast.success("Obrigado pela avaliação!");
    setFormOpen(false);
    qc.invalidateQueries({ queryKey: ["business", slug] });
    qc.invalidateQueries({ queryKey: ["businesses"] });
  };

  return (
    <section className="rounded-2xl bg-card p-5 shadow-sm" aria-labelledby="avaliacoes">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="avaliacoes" className="text-xl font-semibold">Avaliações</h2>
        <div className="flex flex-wrap gap-2">
          {googleUrl && <Button asChild variant="outline" size="sm"><a href={googleUrl} target="_blank" rel="noopener noreferrer">Ver avaliações no Google</a></Button>}
          {user ? (
            <Button variant="accent" size="sm" onClick={() => { setFormOpen(!formOpen); if (mine) { setStars(mine.rating); setComment(mine.comment ?? ""); } }}>{mine ? "Editar avaliação" : "Avaliar"}</Button>
          ) : (
            <Button asChild variant="accent" size="sm"><Link to="/auth" search={{ next: `/negocio/${slug}` }}>Entrar para avaliar</Link></Button>
          )}
        </div>
      </div>
      {count > 0 && (
        <p className="mt-2 flex items-center gap-2 text-lg font-semibold">{formatRating(rating)} <Star className="size-5 fill-sun text-sun" /> <span className="text-sm font-normal text-muted-foreground">({count} {count === 1 ? "avaliação" : "avaliações"})</span></p>
      )}
      {formOpen && (
        <form onSubmit={submit} className="mt-4 space-y-3 rounded-xl bg-muted p-4">
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">Sua nota</legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n} onClick={() => setStars(n)} aria-label={`${n} estrela${n > 1 ? "s" : ""}`} aria-pressed={stars === n} className="grid h-11 w-11 place-items-center">
                  <Star className={`size-7 ${n <= stars ? "fill-sun text-sun" : "text-muted-foreground"}`} />
                </button>
              ))}
            </div>
          </fieldset>
          <label htmlFor="comment" className="block text-sm font-semibold">Comentário</label>
          <Textarea id="comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} rows={3} className="bg-card" placeholder="Conte como foi sua experiência" />
          <Button type="submit" variant="accent" disabled={saving}>{saving ? "Enviando..." : "Enviar avaliação"}</Button>
        </form>
      )}
      {reviews.length === 0 ? (
        <p className="mt-4 text-muted-foreground">Ainda não há avaliações. Seja o primeiro a avaliar!</p>
      ) : (
        <ul className="mt-4 divide-y">
          {reviews.map((r) => (
            <li key={r.id} className="py-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{r.author_name}</p>
                <span className="flex" aria-label={`Nota ${r.rating} de 5`}>
                  {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4 ${n <= r.rating ? "fill-sun text-sun" : "text-border"}`} />)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("pt-BR")}</p>
              {r.comment && <p className="mt-2">{r.comment}</p>}
              {r.reply && (
                <div className="mt-3 rounded-xl border-l-4 border-primary bg-secondary p-3 text-sm">
                  <p className="font-semibold text-primary">Resposta do estabelecimento</p>
                  <p className="mt-1">{r.reply.body}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
