export function shouldEnableMotion(
  prefersReducedMotion: boolean,
  hasIntersectionObserver: boolean,
): boolean {
  return !prefersReducedMotion && hasIntersectionObserver;
}

export function computeStaggerDelay(
  index: number,
  stepMs = 55,
  maxSteps = 5,
): number {
  const safeIndex = Math.max(0, Math.floor(index));
  const safeStep = Math.max(0, stepMs);
  const safeMax = Math.max(0, Math.floor(maxSteps));
  return Math.min(safeIndex, safeMax) * safeStep;
}

function revealAll(elements: HTMLElement[]) {
  document.documentElement.classList.remove("motion-ready");
  elements.forEach((el) => {
    el.dataset.revealState = "visible";
  });
}

export function initializeMotion() {
  const elements = [...document.querySelectorAll<HTMLElement>("[data-reveal]")];
  if (elements.length === 0) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hasIO = "IntersectionObserver" in window;

  if (!shouldEnableMotion(reduced.matches, hasIO)) {
    revealAll(elements);
    return;
  }

  document.documentElement.classList.add("motion-ready");

  document
    .querySelectorAll<HTMLElement>("[data-reveal-group]")
    .forEach((group) => {
      const items = [...group.querySelectorAll<HTMLElement>("[data-reveal]")];
      items.forEach((item, index) => {
        if (!item.style.getPropertyValue("--reveal-delay")) {
          item.style.setProperty(
            "--reveal-delay",
            `${computeStaggerDelay(index)}ms`,
          );
        }
      });
    });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        el.dataset.revealState = "visible";
        observer.unobserve(el);
      });
    },
    {
      threshold: 0.01,
      rootMargin: "0px 0px -40px 0px",
    },
  );

  const viewportThreshold = window.innerHeight * 0.96;
  elements.forEach((el) => {
    if (el.getBoundingClientRect().top <= viewportThreshold) {
      el.dataset.revealState = "visible";
      return;
    }
    observer.observe(el);
  });

  reduced.addEventListener("change", () => {
    if (!reduced.matches) return;
    observer.disconnect();
    revealAll(elements);
  });
}
