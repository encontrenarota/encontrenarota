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