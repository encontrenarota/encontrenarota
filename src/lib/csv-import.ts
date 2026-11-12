import { CATEGORIES, CITIES } from "@/lib/constants";
import { normalize } from "@/lib/business";

export const CSV_HEADERS = ["nome", "categoria", "subcategoria", "cidade", "endereco", "whatsapp", "telefone", "email", "instagram", "site", "descricao", "plano"] as const;

export const CSV_TEMPLATE =
  CSV_HEADERS.join(";") + "\n" + [
    "Pousada Exemplo;Hotéis e Pousadas;;São Miguel dos Milagres;Rua da Praia, 10;82999999999;;contato@exemplo.com;@pousadaexemplo;;Pousada pé na areia;Gratuito",
    "Depósito de Bebidas Exemplo;Bebidas;;Porto de Pedras;Av. Principal, 200;82988888888;;;;;Bebidas geladas com entrega;Gratuito",
    "Restaurante Exemplo;Bares e Restaurantes;;Passo de Camaragibe;Rua do Centro, 5;82977777777;;;;;Frutos do mar;Padrão",
    "Mercadinho Exemplo;Comércio em Geral;Mercadinho;Toda a Rota;;82966666666;;;;;Mercearia do bairro;Gratuito",
  ].join("\n") + "\n";

// Common names people type in spreadsheets -> category slug
export const CATEGORY_ALIASES: Record<string, string> = {
  pousada: "hoteis-e-pousadas", pousadas: "hoteis-e-pousadas", hotel: "hoteis-e-pousadas", hoteis: "hoteis-e-pousadas", hospedagem: "hoteis-e-pousadas",
  restaurante: "bares-e-restaurantes", restaurantes: "bares-e-restaurantes", bar: "bares-e-restaurantes", bares: "bares-e-restaurantes",
  passeio: "passeios", passeiosexperiencias: "passeios", receptivo: "receptivos", transfer: "receptivos",
  pizzaria: "pizzas-burgers-lanches", hamburgueria: "pizzas-burgers-lanches", lanchonete: "pizzas-burgers-lanches", lanches: "pizzas-burgers-lanches",
  depositodebebidas: "bebidas", distribuidoradebebidas: "bebidas", distribuidora: "bebidas", adega: "bebidas",
  servico: "servicos", comercio: "comercio", comercioemgeral: "comercio", loja: "comercio",
  depositodeconstrucao: "deposito-de-construcao", materialdeconstrucao: "deposito-de-construcao", construcao: "deposito-de-construcao",
  salao: "saloes-e-barbearias", salaodebeleza: "saloes-e-barbearias", barbearia: "saloes-e-barbearias",
  acougue: "acougues", farmacia: "farmacias", drogaria: "farmacias", motorista: "motoristas", mototaxi: "motoristas", taxi: "motoristas",
};
const CITY_ALIASES: Record<string, string> = {
  milagres: "sao-miguel-dos-milagres", saomiguel: "sao-miguel-dos-milagres", passo: "passo-de-camaragibe", camaragibe: "passo-de-camaragibe",
  portodepedras: "porto-de-pedras", todas: "toda-a-rota", todasasregioes: "toda-a-rota", todaarota: "toda-a-rota", rota: "toda-a-rota",
};
const key = (v: string) => normalize(v).replace(/[^a-z0-9]/g, "");
export function findCategory(v: string) {
  return match(CATEGORIES, v, (c) => c.pt) ?? CATEGORIES.find((c) => c.slug === CATEGORY_ALIASES[key(v)] || key(c.pt) === key(v));
}
export function findCity(v: string) {
  return match(CITIES, v, (c) => c.name) ?? CITIES.find((c) => c.slug === CITY_ALIASES[key(v)] || key(c.name) === key(v));
}

export function parseCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, "");
  const first = t.split(/\r?\n/)[0] ?? "";
  const sep = (first.match(/;/g)?.length ?? 0) >= (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const match = <T extends { slug: string }>(list: readonly T[], v: string, name: (x: T) => string) => {
  const n = normalize(v);
  return list.find((x) => x.slug === n || normalize(name(x)) === n);
};

export function planFrom(v: string) {
  const n = normalize(v);
  if (!n || n === "gratuito") return "gratuito";
  if (n === "padrao") return "destaque";
  if (n === "destaque") return "premium";
  return null;
}

export type ImportRow = { line: number; errors: string[]; data: Record<string, string | null> };

export function buildRows(table: string[][], subs: { category: string; slug: string; name: string }[]): ImportRow[] {
  const [head, ...body] = table;
  if (!head) return [];
  const idx = (k: string) => head.findIndex((h) => normalize(h).replace(/\s+/g, "") === k);
  const get = (r: string[], k: string) => (idx(k) >= 0 ? (r[idx(k)] ?? "").trim() : "");
  return body.map((r, i) => {
    const errors: string[] = [];
    const name = get(r, "nome");
    if (!name) errors.push("Nome vazio");
    const cat = findCategory(get(r, "categoria"));
    if (!cat) errors.push("Categoria inválida");
    const city = findCity(get(r, "cidade"));
    if (!city) errors.push("Cidade inválida");
    let sub: string | null = null;
    const subRaw = get(r, "subcategoria");
    if (subRaw && cat) {
      const s = match(subs.filter((x) => x.category === cat.slug), subRaw, (x) => x.name);
      if (!s) errors.push("Subcategoria inválida"); else sub = s.slug;
    }
    const plan = planFrom(get(r, "plano"));
    if (!plan) errors.push("Plano inválido");
    const opt = (k: string) => get(r, k) || null;
    return {
      line: i + 2,
      errors,
      data: {
        name, category: cat?.slug ?? "", subcategory: sub, city: city?.slug ?? "", plan: plan ?? "gratuito",
        address: opt("endereco"), whatsapp: get(r, "whatsapp").replace(/\D/g, "") || null,
        phone: opt("telefone"), email: opt("email"), instagram: opt("instagram"),
        website: opt("site"), description: opt("descricao"),
      },
    };
  });
}
