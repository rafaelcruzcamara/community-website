export function initializeCarousel(root: HTMLElement) {
  const slides = [...root.querySelectorAll<HTMLElement>("[data-slide]")];
  const dots = [
    ...root.querySelectorAll<HTMLButtonElement>("[data-slide-index]"),
  ];
  if (slides.length < 2) return;
  root.dataset.carouselReady = "true";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0;
  let paused = reduced.matches;
  let hovered = false;
  let focused = root.contains(document.activeElement);
  let timer: ReturnType<typeof setInterval> | undefined;

  const show = (next: number) => {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle("active", i === index);
      slide.setAttribute("aria-hidden", String(i !== index));
      slide.inert = i !== index;
    });
    dots.forEach((dot, i) => {
      dot.setAttribute("aria-pressed", String(i === index));
      dot.classList.toggle("active", i === index);
    });
  };

  const sync = () => {
    clearInterval(timer);
    if (!paused && !hovered && !focused && !document.hidden) {
      timer = setInterval(() => show(index + 1), 5000);
    }
  };

  dots.forEach((dot, i) =>
    dot.addEventListener("click", () => {
      show(i);
      paused = true;
      sync();
    }),
  );

  root.addEventListener("focusin", () => {
    focused = true;
    sync();
  });
  root.addEventListener("focusout", (event) => {
    focused = root.contains(event.relatedTarget as Node | null);
    sync();
  });
  root.addEventListener("mouseenter", () => {
    hovered = true;
    sync();
  });
  root.addEventListener("mouseleave", () => {
    hovered = false;
    sync();
  });
  reduced.addEventListener("change", () => {
    paused = reduced.matches;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  show(0);
  sync();
}
