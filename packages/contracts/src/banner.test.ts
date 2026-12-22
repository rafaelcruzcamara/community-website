import { describe, expect, it } from "vitest";
import { HomeCarouselBlockSchema } from "./blocks/home";
const slide = { id: "foto", image: { src: "/foto.webp" }, alt: "Encontro" };
describe("destinos independentes", () => {
  it("mantém caminhos internos, links externos e imagens sem destino", () => {
    const slides = [
      { ...slide, href: "/eventos.html" },
      { ...slide, id: "outra", href: "https://example.org/agenda?a=1" },
      { ...slide, id: "ultima" },
    ];
    expect(HomeCarouselBlockSchema.parse({ slides }).slides).toEqual(slides);
  });
  it.each([
    "javascript:alert(1)",
    "//example.org",
    "data:text/html,test",
    "http://example.org",
  ])("rejeita %s", (href) => {
    expect(
      HomeCarouselBlockSchema.safeParse({ slides: [{ ...slide, href }] })
        .success,
    ).toBe(false);
  });
});
