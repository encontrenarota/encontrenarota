import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/constants";

describe("catálogo único de categorias", () => {
  it("mantém as 13 categorias na ordem de relevância solicitada", () => {
    expect(CATEGORIES.map((category) => category.slug)).toEqual([
      "hoteis-e-pousadas", "bares-e-restaurantes", "passeios", "receptivos",
      "pizzas-burgers-lanches", "bebidas", "servicos", "comercio",
      "deposito-de-construcao", "saloes-e-barbearias", "acougues", "farmacias", "motoristas",
    ]);
  });

  it("não classifica nenhuma categoria por público", () => {
    expect(CATEGORIES.some((category) => "audience" in category)).toBe(false);
  });
});
import { servesCity } from "@/lib/constants";
describe("Toda a Rota", () => {
  it("aparece no filtro de qualquer cidade", () => {
    expect(servesCity("toda-a-rota", "porto-de-pedras")).toBe(true);
    expect(servesCity("passo-de-camaragibe", "porto-de-pedras")).toBe(false);
  });
});
