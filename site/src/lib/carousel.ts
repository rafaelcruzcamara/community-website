export function initializeCarousel(root: HTMLElement) {
  const slides = [...root.querySelectorAll<HTMLElement>("[data-slide]")];
  const dots = [
    ...root.querySelectorAll<HTMLButtonElement>("[data-slide-index]"),
  ];
  const pause = root.querySelector<HTMLButtonElement>("[data-carousel-pause]");
  if (slides.length < 2 || !pause) return;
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
    dots.forEach((dot, i) =>
      dot.setAttribute("aria-pressed", String(i === index)),
    );
    dots.forEach((dot, i) => dot.classList.toggle("active", i === index));
  };
  const sync = () => {
    clearInterval(timer);
    pause.textContent = paused ? "Reproduzir carrossel" : "Pausar carrossel";
    pause.setAttribute("aria-pressed", String(paused));
    if (!paused && !hovered && !focused && !document.hidden)
      timer = setInterval(() => show(index + 1), 5000);
  };
  pause.addEventListener("click", () => {
    paused = !paused;
    sync();
  });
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
