export function initializeHomeCardLinks() {
  document
    .querySelectorAll<HTMLElement>(
      ".home-page .media-card, .home-page .editorial-card",
    )
    .forEach((card) => {
      if (card.matches("[data-home-carousel]")) return;
      if (card.closest("[data-home-carousel]")) return;

      const link = card.querySelector<HTMLAnchorElement>("a");
      if (!link) return;

      card.style.cursor = "pointer";
      card.addEventListener("click", (event) => {
        const selectedText = window.getSelection()?.toString();
        const target = event.target as Node | null;
        if (
          target &&
          target !== link &&
          !link.contains(target) &&
          !selectedText
        ) {
          link.click();
        }
      });
    });
}
