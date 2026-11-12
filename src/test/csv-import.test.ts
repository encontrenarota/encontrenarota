import { describe, it, expect } from "vitest";
import { parseCsv, buildRows, planFrom } from "@/lib/csv-import";

describe("importação CSV", () => {
  it("lê ; e aspas", () => {
    expect(parseCsv('a;b\n"x;1";y\n')).toEqual([["a", "b"], ["x;1", "y"]]);
  });
  it("mapeia nomes de planos exibidos", () => {
    expect(planFrom("Padrão")).toBe("destaque");
    expect(planFrom("Destaque")).toBe("premium");
    expect(planFrom("")).toBe("gratuito");
  });
  it("valida categoria e cidade por nome", () => {
    const rows = buildRows(parseCsv("nome,categoria,cidade\nBar X,Bares e Restaurantes,Porto de Pedras\nY,Nada,Lugar\n"), []);
    expect(rows[0].errors).toEqual([]);
    expect(rows[0].data.city).toBe("porto-de-pedras");
    expect(rows[1].errors).toContain("Categoria inválida");
  });
});

import { findCategory, findCity } from "@/lib/csv-import";
describe("aliases", () => {
  it("maps Depósito de Bebidas to bebidas", () => expect(findCategory("Depósito de Bebidas")?.slug).toBe("bebidas"));
  it("maps Pousada to hoteis-e-pousadas", () => expect(findCategory("pousada")?.slug).toBe("hoteis-e-pousadas"));
  it("maps Milagres city", () => expect(findCity("Milagres")?.slug).toBe("sao-miguel-dos-milagres"));
});
