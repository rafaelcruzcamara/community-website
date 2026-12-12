/**
 * Carrossel silencioso (crossfade automático, sem botões de avançar/voltar)
 * para cards fotográficos de destaque. Respeita prefers-reduced-motion.
 */
export function initializeAmbientCardCarousels() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches) return;

  document
    .querySelectorAll<HTMLElement>("[data-ambient-carousel]")
    .forEach((container) => {
      const slides = [
        ...container.querySelectorAll<HTMLElement>("[data-ambient-slide]"),
      ];
      if (slides.length < 2) return;

      let current = 0;
      const advance = () => {
        if (document.hidden) return;
        slides[current].classList.remove("is-active");
        current = (current + 1) % slides.length;
        slides[current].classList.add("is-active");
      };

      const interval = window.setInterval(advance, 2600);
      reduced.addEventListener(
        "change",
        () => {
          if (reduced.matches) window.clearInterval(interval);
        },
        { once: true },
      );
    });
}
