export function initializeNavigation() {
  document.querySelectorAll<HTMLElement>("[data-mises-nav]").forEach((nav) => {
    if (nav.dataset.navReady === "true") return;
    nav.dataset.navReady = "true";

    const toggle = nav.querySelector<HTMLButtonElement>(
      "[data-mises-nav-toggle]",
    );
    if (!toggle) return;

    const setOpen = (open: boolean) => {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    };

    toggle.addEventListener("click", () => {
      setOpen(!nav.classList.contains("is-open"));
    });

    nav.querySelectorAll<HTMLAnchorElement>("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (nav.classList.contains("is-open")) setOpen(false);
      });
    });

    document.addEventListener("click", (event) => {
      if (
        nav.classList.contains("is-open") &&
        !nav.contains(event.target as Node | null)
      ) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !nav.classList.contains("is-open")) return;
      setOpen(false);
      toggle.focus();
    });
  });
}
