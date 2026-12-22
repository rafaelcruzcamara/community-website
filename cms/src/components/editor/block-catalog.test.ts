import { describe, expect, it } from "vitest";
import { PAGE_CATALOG, sectionName } from "./block-catalog";

describe("identificação de seções", () => {
  it("usa o nome salvo sem trocar a chave", () => {
    expect(
      sectionName(PAGE_CATALOG.home, "boletim", {
        sectionTitle: " Notícias da comunidade ",
      }),
    ).toBe("Notícias da comunidade");
    expect(
      sectionName(PAGE_CATALOG.home, "boletim", { sectionTitle: " " }),
    ).toBe("Lista de notícias");
    expect(sectionName(PAGE_CATALOG.home, "hero_showcase", {})).toBe(
      "Destaque da página inicial",
    );
  });
});
