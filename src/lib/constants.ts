// Fixed data: cities, categories, plans. Edit here to change catalog.
export const CITIES = [
  { slug: "sao-miguel-dos-milagres", name: "São Miguel dos Milagres", lat: -9.2655, lng: -35.372 },
  { slug: "passo-de-camaragibe", name: "Passo de Camaragibe", lat: -9.24, lng: -35.49 },
  { slug: "porto-de-pedras", name: "Porto de Pedras", lat: -9.16, lng: -35.30 },
  { slug: "toda-a-rota", name: "Toda a Rota", lat: -9.22, lng: -35.38 },
] as const;

export type Category = {
  slug: string;
  pt: string;
  en: string;
  icon: string; // lucide icon name key
  tone: 1 | 2 | 3 | 4 | 5 | 6;
  intro: string;
};

export const CATEGORIES: Category[] = [
  { slug: "hoteis-e-pousadas", pt: "Hotéis e Pousadas", en: "Hotels & Inns", icon: "BedDouble", tone: 1, intro: "Pousadas pé na areia, hotéis charmosos e refúgios tranquilos para descansar na Rota Ecológica." },
  { slug: "bares-e-restaurantes", pt: "Bares e Restaurantes", en: "Bars & Restaurants", icon: "UtensilsCrossed", tone: 2, intro: "Frutos do mar, comida regional e bares à beira-mar para todos os gostos." },
  { slug: "passeios", pt: "Passeios e Experiências", en: "Tours & Experiences", icon: "Sailboat", tone: 4, intro: "Buggy, barco, piscinas naturais, mergulho, jangada e turismo ecológico." },
  { slug: "receptivos", pt: "Receptivos", en: "Transfers & Agencies", icon: "Bus", tone: 4, intro: "Transfers, city tours e agências que recebem você na rota." },
  { slug: "pizzas-burgers-lanches", pt: "Pizzas, Burgers e Lanches", en: "Pizza, Burgers & Snacks", icon: "Pizza", tone: 3, intro: "Pizzarias, hamburguerias e lanchonetes da região, muitas com delivery." },
  { slug: "bebidas", pt: "Bebidas", en: "Drinks", icon: "Wine", tone: 5, intro: "Distribuidoras, adegas e entrega de bebidas geladas." },
  { slug: "servicos", pt: "Serviços", en: "Services", icon: "Wrench", tone: 4, intro: "Pedreiros, gesseiros, pintores, eletricistas e outros profissionais da região." },
  { slug: "comercio", pt: "Comércio em Geral", en: "General Stores", icon: "Store", tone: 6, intro: "Mercadinhos, lojas e comércio local." },
  { slug: "deposito-de-construcao", pt: "Depósito de Construção", en: "Building Supplies", icon: "Warehouse", tone: 3, intro: "Materiais de construção, ferragens e tintas com entrega na região." },
  { slug: "saloes-e-barbearias", pt: "Salão de Beleza e Barbearias", en: "Beauty & Barbers", icon: "Scissors", tone: 5, intro: "Salões de beleza, barbearias e cuidados pessoais." },
  { slug: "acougues", pt: "Açougues", en: "Butchers", icon: "Beef", tone: 2, intro: "Carnes frescas e açougues da região." },
  { slug: "farmacias", pt: "Farmácias", en: "Pharmacies", icon: "Pill", tone: 1, intro: "Farmácias e drogarias, muitas com entrega." },
  { slug: "motoristas", pt: "Motoristas", en: "Drivers", icon: "Car", tone: 6, intro: "Motoristas particulares e mototáxis de confiança." },
];

export const SUBCATEGORIES: Record<string, { slug: string; pt: string; en: string }[]> = {
  servicos: [
    { slug: "pedreiro", pt: "Pedreiro", en: "Mason" },
    { slug: "gesseiro", pt: "Gesseiro", en: "Plasterer" },
    { slug: "pintor", pt: "Pintor", en: "Painter" },
    { slug: "eletricista", pt: "Eletricista", en: "Electrician" },
    { slug: "encanador", pt: "Encanador", en: "Plumber" },
    { slug: "marceneiro", pt: "Marceneiro", en: "Carpenter" },
    { slug: "diarista", pt: "Diarista", en: "Housekeeper" },
    { slug: "jardineiro", pt: "Jardineiro", en: "Gardener" },
    { slug: "ar-condicionado", pt: "Ar-condicionado", en: "Air conditioning" },
    { slug: "outros", pt: "Outros serviços", en: "Other services" },
  ],
};

export const PLANS = [
  { id: "gratuito", name: "Gratuito", price: "R$ 0", photos: 3, features: ["Aparece na lista e na busca", "Até 3 fotos", "Botão de WhatsApp", "Avaliações de clientes"] },
  { id: "destaque", name: "Padrão", price: "Em breve", photos: 6, features: ["Tudo do Gratuito", "Seção \"Em Destaque\" da home", "Selo \"Padrão\"", "Até 6 fotos"] },
  { id: "premium", name: "Destaque", price: "Em breve", photos: 10, features: ["Tudo do Padrão", "Primeira posição na categoria", "Até 10 fotos", "Relatório detalhado de visualizações e cliques"] },
] as const;

export const PAYMENTS = [
  { id: "dinheiro", pt: "Dinheiro" },
  { id: "pix", pt: "Pix" },
  { id: "cartao", pt: "Cartão" },
];

export const DAYS = [
  { id: "dom", pt: "Domingo" },
  { id: "seg", pt: "Segunda" },
  { id: "ter", pt: "Terça" },
  { id: "qua", pt: "Quarta" },
  { id: "qui", pt: "Quinta" },
  { id: "sex", pt: "Sexta" },
  { id: "sab", pt: "Sábado" },
] as const;

export const SUPPORT_WHATSAPP = "5582999999999"; // TODO: número real de suporte

export const getCategory = (slug?: string | null) => CATEGORIES.find((c) => c.slug === slug);
export const ALL_ROUTE_CITY = "toda-a-rota";
/** Business with city "toda-a-rota" serves every city. */
export const servesCity = (bizCity: string, wanted?: string | null) =>
  !wanted || bizCity === wanted || bizCity === ALL_ROUTE_CITY;
export const getCity = (slug?: string | null) => CITIES.find((c) => c.slug === slug);
export const getSub = (cat?: string | null, sub?: string | null) =>
  (cat ? SUBCATEGORIES[cat] : undefined)?.find((s) => s.slug === sub);
