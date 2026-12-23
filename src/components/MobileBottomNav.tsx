import { Link, useLocation } from "@tanstack/react-router";
import { Building2, CirclePlus, Crown, House, Map } from "lucide-react";
import { useT, type TKey } from "@/lib/i18n";

const ITEMS: { to: "/" | "/estabelecimentos" | "/mapa" | "/planos" | "/cadastrar"; k: TKey; I: typeof House }[] = [
  { to: "/", k: "home", I: House },
  { to: "/estabelecimentos", k: "listings", I: Building2 },
  { to: "/mapa", k: "map", I: Map },
  { to: "/planos", k: "plans", I: Crown },
  { to: "/cadastrar", k: "register", I: CirclePlus },
];

const HIDDEN_PREFIXES = ["/admin", "/auth", "/cadastrar", "/negocio", "/painel", "/reset-password"];

export function shouldShowMobileNav(pathname: string) {
  return !HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function MobileBottomNav() {
  const { t } = useT();
  const pathname = useLocation({ select: (location) => location.pathname });
  if (!shouldShowMobileNav(pathname)) return null;

  return (
    <nav aria-label="Navegação inferior" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-lg backdrop-blur lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {ITEMS.map(({ to, k, I }) => {
          const active = to === "/"
            ? pathname === "/"
            : pathname === to || pathname.startsWith(`${to}/`) || (to === "/estabelecimentos" && pathname.startsWith("/categoria/"));
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}
            >
              <I className="size-5" aria-hidden />
              <span className="max-w-full truncate">{t(k)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
