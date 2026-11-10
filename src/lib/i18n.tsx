import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Lang = "pt" | "en";

const DICT = {
  home: { pt: "Início", en: "Home" },
  listings: { pt: "Estabelecimentos", en: "Places" },
  map: { pt: "Mapa", en: "Map" },
  plans: { pt: "Planos", en: "Plans" },
  register: { pt: "Cadastre seu negócio", en: "List your business" },
  registerBtn: { pt: "Cadastrar meu negócio", en: "List my business" },
  login: { pt: "Entrar", en: "Sign in" },
  logout: { pt: "Sair", en: "Sign out" },
  dashboard: { pt: "Meu painel", en: "My dashboard" },
  admin: { pt: "Administração", en: "Admin" },
  unpublish: { pt: "Despublicar", en: "Unpublish" },
  deleteBusiness: { pt: "Excluir", en: "Delete" },
  deleteBusinessTitle: { pt: "Excluir estabelecimento?", en: "Delete business?" },
  deleteBusinessWarning: { pt: "Esta exclusão é definitiva e remove também as fotos, avaliações e relatórios vinculados.", en: "This permanently deletes the business and its linked photos, reviews and reports." },
  cancel: { pt: "Cancelar", en: "Cancel" },
  confirmDelete: { pt: "Excluir definitivamente", en: "Delete permanently" },
  unpublishedBusiness: { pt: "Estabelecimento despublicado. Está em análise e pode ser aprovado novamente.", en: "Business unpublished. It is pending review and can be approved again." },
  deletedBusiness: { pt: "Estabelecimento excluído.", en: "Business deleted." },
  businessActionFailed: { pt: "Não foi possível concluir a ação. Tente novamente.", en: "Could not complete the action. Please try again." },
  search: { pt: "Buscar", en: "Search" },
  searchPh: { pt: "O que você procura?", en: "What are you looking for?" },
  allRegions: { pt: "Todas as regiões", en: "All regions" },
  details: { pt: "Ver detalhes", en: "View details" },
  whatsapp: { pt: "WhatsApp", en: "WhatsApp" },
  new: { pt: "Novo na rota", en: "New on the route" },
  featured: { pt: "Destaque", en: "Featured" },
  verified: { pt: "Verificado", en: "Verified" },
  quickLinks: { pt: "Links rápidos", en: "Quick links" },
  regions: { pt: "Regiões atendidas", en: "Regions served" },
  support: { pt: "Suporte no WhatsApp", en: "WhatsApp support" },
  terms: { pt: "Termos de Uso", en: "Terms of Use" },
  privacy: { pt: "Política de Privacidade", en: "Privacy Policy" },
  footerTag: { pt: "O guia local da Rota Ecológica dos Milagres.", en: "The local guide to the Milagres Ecological Route." },
  menu: { pt: "Menu", en: "Menu" },
} as const;

export type TKey = keyof typeof DICT;

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string }>({
  lang: "pt",
  setLang: () => {},
  t: (k) => DICT[k].pt,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("pt");
  useEffect(() => {
    const s = localStorage.getItem("lang");
    if (s === "en") setLangState("en");
  }, []);
  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("lang", l);
    document.documentElement.lang = l === "pt" ? "pt-BR" : "en";
  };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => DICT[k][lang] }}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);
