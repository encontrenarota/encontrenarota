import { describe, it, expect } from "vitest";
import { whatsappLink, isOpenNow, normalize, shuffle } from "@/lib/business";

describe("regras de negócio", () => {
  it("link do WhatsApp usa 55 + número e mensagem padrão", () => {
    const url = whatsappLink("(82) 99999-0001", "Pousada X");
    expect(url.startsWith("https://wa.me/5582999990001?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toBe("Olá! Vi o Pousada X no Encontre na Rota e gostaria de mais informações.");
  });
  it("aberto agora respeita fuso de Alagoas (UTC-3)", () => {
    const hours = { seg: { open: "08:00", close: "18:00" } };
    // Monday 2026-10-12 13:00 UTC = 10:00 local
    expect(isOpenNow(hours, new Date("2026-10-12T13:00:00Z"))).toBe(true);
    // 22:00 UTC = 19:00 local
    expect(isOpenNow(hours, new Date("2026-10-12T22:00:00Z"))).toBe(false);
  });
  it("busca ignora acentos e maiúsculas", () => {
    expect(normalize("São MIGUEL")).toBe("sao miguel");
  });
  it("embaralhar mantém todos os itens, sem duplicar nem perder", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
    const out = shuffle(ids);
    expect(out).toHaveLength(ids.length);
    expect([...out].sort()).toEqual([...ids].sort());
    expect(ids).toEqual(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"]);
  });
});
