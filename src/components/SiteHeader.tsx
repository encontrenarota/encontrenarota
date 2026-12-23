import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { brandingQuery } from "@/lib/queries";
import type { LogoSlot } from "@/lib/branding";
import { Button } from "./ui/button";
import { useT, type TKey } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { InstallAppButton } from "./InstallAppButton";
import logoLight from "@/assets/logo-encontre-na-rota.png.asset.json";
import logoDark from "@/assets/logo-encontre-na-rota-dark.png.asset.json";

const LINKS: { to: "/" | "/estabelecimentos" | "/mapa" | "/planos" | "/cadastrar"; k: TKey }[] = [
  { to: "/", k: "home" },
  { to: "/estabelecimentos", k: "listings" },
  { to: "/mapa", k: "map" },
  { to: "/planos", k: "plans" },
  { to: "/cadastrar", k: "register" },
];

export function Logo({ light, slot = "header" }: { light?: boolean; slot?: LogoSlot }) {
  const { data } = useSuspenseQuery(brandingQuery);
  const custom = data.find((item) => item.slot === slot);
  // Brand wordmark: white version for dark surfaces, green version for light ones.
  return (
    <Link to="/" className="flex min-w-0 items-center" aria-label="Encontre na Rota — início">
      <img
        src={custom?.url ?? (light ? logoLight : logoDark).url}
        alt="Encontre na Rota"
        width={1920}
        height={368}
        className="h-8 w-auto max-w-full object-contain sm:h-9"
      />
    </Link>
  );
}

export function SiteHeader() {
  const { t, lang, setLang } = useT();
  const { user, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const signOut = async () => {
    await qc.cancelQueries();
    await supabase.auth.signOut();
    setOpen(false);
    navigate({ to: "/", replace: true });
  };

  const LangToggle = (
    <div className="flex rounded-lg bg-primary-dark p-0.5 text-xs font-semibold" role="group" aria-label="Idioma / Language">
      {(["pt", "en"] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
          className={`h-9 min-w-9 rounded-md px-2 uppercase ${lang === l ? "bg-primary-foreground text-primary" : "text-primary-foreground"}`}>
          {l === "pt" ? "PT" : "EN"}
        </button>
      ))}
    </div>
  );

  return (
    <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 lg:flex lg:justify-between">
        <Logo light />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Principal">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-primary-dark" activeProps={{ className: "bg-primary-dark" }} activeOptions={{ exact: l.to === "/" }}>
              {t(l.k)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">{LangToggle}</div>
          {user ? (
            <div className="hidden items-center gap-2 lg:flex">
              {isAdmin && <Button asChild variant="ghost" className="text-primary-foreground hover:bg-primary-dark"><Link to="/admin">{t("admin")}</Link></Button>}
              <Button asChild variant="accent"><Link to="/painel">{t("dashboard")}</Link></Button>
              <Button variant="ghost" className="text-primary-foreground hover:bg-primary-dark" onClick={signOut}>{t("logout")}</Button>
            </div>
          ) : (
            <Button asChild variant="accent" className="hidden lg:inline-flex"><Link to="/auth">{t("login")}</Link></Button>
          )}
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-dark lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t("menu")}>
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </Button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-primary-dark bg-primary px-4 pb-4 lg:hidden" aria-label="Menu móvel">
          <ul className="flex flex-col py-2">
            {LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} onClick={() => setOpen(false)} className="flex h-12 items-center rounded-lg px-3 font-medium hover:bg-primary-dark">{t(l.k)}</Link>
              </li>
            ))}
            {user && (
              <li><Link to="/painel" onClick={() => setOpen(false)} className="flex h-12 items-center rounded-lg px-3 font-medium hover:bg-primary-dark">{t("dashboard")}</Link></li>
            )}
            {isAdmin && (
              <li><Link to="/admin" onClick={() => setOpen(false)} className="flex h-12 items-center rounded-lg px-3 font-medium hover:bg-primary-dark">{t("admin")}</Link></li>
            )}
          </ul>
          <div className="mb-3"><InstallAppButton /></div>
          <div className="flex items-center justify-between gap-3">
            {LangToggle}
            {user ? (
              <Button variant="accent" onClick={signOut}>{t("logout")}</Button>
            ) : (
              <Button asChild variant="accent"><Link to="/auth" onClick={() => setOpen(false)}>{t("login")}</Link></Button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
