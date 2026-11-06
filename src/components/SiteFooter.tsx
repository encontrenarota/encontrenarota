import { Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { Logo } from "./SiteHeader";
import { Button } from "./ui/button";
import { CITIES, SUPPORT_WHATSAPP } from "@/lib/constants";
import { useT } from "@/lib/i18n";

export function SiteFooter() {
  const { t } = useT();
  return (
    <footer className="bg-primary-dark text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Logo light slot="footer" />
          <p className="text-sm opacity-85">{t("footerTag")}</p>
        </div>
        <div>
          <h2 className="mb-3 font-semibold">{t("quickLinks")}</h2>
          <ul className="space-y-2 text-sm opacity-90">
            <li><Link to="/estabelecimentos" className="hover:underline">{t("listings")}</Link></li>
            <li><Link to="/mapa" className="hover:underline">{t("map")}</Link></li>
            <li><Link to="/planos" className="hover:underline">{t("plans")}</Link></li>
            <li><Link to="/cadastrar" className="hover:underline">{t("register")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 font-semibold">{t("regions")}</h2>
          <ul className="space-y-2 text-sm opacity-90">
            {CITIES.map((c) => (
              <li key={c.slug}><Link to="/estabelecimentos" search={{ cidade: c.slug }} className="hover:underline">{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div className="space-y-3">
          <Button asChild variant="whatsapp">
            <a href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent("Olá! Preciso de ajuda com o Encontre na Rota.")}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle /> {t("support")}
            </a>
          </Button>
          <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm opacity-90">
            <li><Link to="/termos" className="hover:underline">{t("terms")}</Link></li>
            <li><Link to="/privacidade" className="hover:underline">{t("privacy")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-primary px-4 py-4 text-center text-xs opacity-75">© {new Date().getFullYear()} Encontre na Rota · Rota Ecológica dos Milagres, Alagoas</div>
    </footer>
  );
}
