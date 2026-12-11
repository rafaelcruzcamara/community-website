function animateNumber(element: HTMLElement, target: number, duration = 2000) {
  let startTime: number | null = null;
  const hasDecimals = target % 1 !== 0;

  const step = (timestamp: number) => {
    if (startTime === null) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = eased * target;

    if (progress < 1) {
      element.textContent = hasDecimals
        ? value.toFixed(1)
        : String(Math.floor(value));
      window.requestAnimationFrame(step);
    } else {
      element.textContent = String(target);
    }
  };

  window.requestAnimationFrame(step);
}

export function initializeCounters(selector: string, threshold = 0.25) {
  const elements = [...document.querySelectorAll<HTMLElement>(selector)];
  if (elements.length === 0) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target as HTMLElement;
        if (element.dataset.counted === "true") return;

        const target = Number(element.getAttribute("data-target"));
        if (Number.isFinite(target)) {
          animateNumber(element, target);
        }
        element.dataset.counted = "true";
        observer.unobserve(element);
      });
    },
    { threshold },
  );

  elements.forEach((el) => observer.observe(el));
}
