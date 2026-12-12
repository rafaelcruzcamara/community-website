export function initializeNavigation() {
  document.querySelectorAll<HTMLElement>("[data-mises-nav]").forEach((nav) => {
    if (nav.dataset.navReady === "true") return;
    nav.dataset.navReady = "true";

    const toggle = nav.querySelector<HTMLButtonElement>(
      "[data-mises-nav-toggle]",
    );
    const dropdowns = Array.from(
      nav.querySelectorAll<HTMLDetailsElement>("[data-nav-dropdown]"),
    );

    const closeDropdowns = (except?: HTMLDetailsElement) => {
      dropdowns.forEach((dropdown) => {
        if (dropdown !== except && dropdown.open) {
          dropdown.open = false;
        }
      });
    };

    const setOpen = (open: boolean) => {
      nav.classList.toggle("is-open", open);
      if (toggle) {
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      }
      if (!open) {
        closeDropdowns();
      }
    };

    if (toggle) {
      toggle.addEventListener("click", () => {
        setOpen(!nav.classList.contains("is-open"));
      });
    }

    dropdowns.forEach((dropdown) => {
      dropdown.addEventListener("toggle", () => {
        if (dropdown.open) {
          closeDropdowns(dropdown);
        }
      });
    });

    nav.querySelectorAll<HTMLAnchorElement>("a").forEach((link) => {
      link.addEventListener("click", () => {
        closeDropdowns();
        if (nav.classList.contains("is-open")) setOpen(false);
      });
    });

    document.addEventListener("click", (event) => {
      const target = event.target as Node | null;
      if (!target || nav.contains(target)) return;
      closeDropdowns();
      if (nav.classList.contains("is-open")) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;

      const openDropdown = dropdowns.find((dropdown) => dropdown.open);
      if (openDropdown) {
        const summary = openDropdown.querySelector<HTMLElement>("summary");
        openDropdown.open = false;
        summary?.focus();
        return;
      }

      if (nav.classList.contains("is-open")) {
        setOpen(false);
        toggle?.focus();
      }
    });
  });
}
