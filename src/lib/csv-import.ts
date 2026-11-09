import { CATEGORIES, CITIES } from "@/lib/constants";
import { normalize } from "@/lib/business";

export const CSV_HEADERS = ["nome", "categoria", "subcategoria", "cidade", "endereco", "whatsapp", "telefone", "email", "instagram", "site", "descricao", "plano"] as const;

export const CSV_TEMPLATE =
  CSV_HEADERS.join(";") +
  "\nPousada Exemplo;Hotéis e Pousadas;;São Miguel dos Milagres;Rua da Praia, 10;82999999999;;contato@exemplo.com;@pousadaexemplo;;Pousada pé na areia;Gratuito\n";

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
    const cat = match(CATEGORIES, get(r, "categoria"), (c) => c.pt);
    if (!cat) errors.push("Categoria inválida");
    const city = match(CITIES, get(r, "cidade"), (c) => c.name);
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
