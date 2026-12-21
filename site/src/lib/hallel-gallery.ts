import { initializeVisibleVideos } from "./video-autoplay";

export function getNextLightboxIndex(
  currentIndex: number,
  delta: number,
  total: number,
): number {
  if (total <= 0) return -1;
  return (((currentIndex + delta) % total) + total) % total;
}

export function pickMorphIconIndex(
  charIndex: number,
  iconCount: number,
): number {
  if (iconCount <= 0) return -1;
  return Math.abs(charIndex % iconCount);
}

export function isSafeSameOriginMediaUrl(
  rawUrl: string,
  baseHref: string,
  origin: string,
): string | null {
  if (!rawUrl.trim()) return null;
  try {
    const resolved = new URL(rawUrl, baseHref);
    if (resolved.origin !== origin) return null;
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return null;
    }
    return resolved.href;
  } catch {
    return null;
  }
}

function formatCounter(index: number, total: number): string {
  return `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
}

function initializeMorphHeading(): void {
  const headings = [
    ...document.querySelectorAll<HTMLElement>("[data-morph-heading]"),
  ];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  headings.forEach((heading) => {
    const chars = [
      ...heading.querySelectorAll<HTMLElement>("[data-morph-char]"),
    ];
    const timers = new WeakMap<HTMLElement, number>();

    const deactivateLater = (el: HTMLElement, delayMs: number) => {
      const prev = timers.get(el);
      if (prev) window.clearTimeout(prev);
      const id = window.setTimeout(() => {
        delete el.dataset.active;
        timers.delete(el);
      }, delayMs);
      timers.set(el, id);
    };

    chars.forEach((el) => {
      el.addEventListener("pointerenter", () => {
        const prev = timers.get(el);
        if (prev) window.clearTimeout(prev);
        el.dataset.active = "true";
      });

      el.addEventListener("pointerleave", () => {
        deactivateLater(el, reducedMotion.matches ? 0 : 420);
      });
    });

    heading.addEventListener("pointerleave", () => {
      chars.forEach((el) => {
        deactivateLater(el, reducedMotion.matches ? 0 : 280);
      });
    });
  });
}

export function initializeHallelExperience(): void {
  initializeVisibleVideos();
  initializeMorphHeading();

  const mediaButtons = [
    ...document.querySelectorAll<HTMLButtonElement>("[data-hallel-media-item]"),
  ];
  const lightbox = document.getElementById(
    "hallel-lightbox",
  ) as HTMLDialogElement | null;
  const lbStage = document.querySelector<HTMLElement>("[data-hallel-lb-stage]");
  const lbCounter = document.querySelector<HTMLElement>(
    "[data-hallel-lb-counter]",
  );
  const lbClose = document.querySelector<HTMLButtonElement>(
    "[data-hallel-lb-close]",
  );
  const lbPrev = document.querySelector<HTMLButtonElement>(
    "[data-hallel-lb-prev]",
  );
  const lbNext = document.querySelector<HTMLButtonElement>(
    "[data-hallel-lb-next]",
  );

  let currentIndex = 0;
  let opener: HTMLElement | null = null;

  function renderLightboxItem(index: number): void {
    if (!lightbox || !lbStage) return;
    const item = mediaButtons[index];
    if (!item) return;

    currentIndex = index;
    const safeUrl = isSafeSameOriginMediaUrl(
      item.dataset.mediaSrc || "",
      window.location.href,
      window.location.origin,
    );
    if (!safeUrl) return;

    lbStage.replaceChildren();
    if (item.dataset.mediaType === "video") {
      const video = document.createElement("video");
      video.src = safeUrl;
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.className = "hallel-lb__media";
      const safePoster = isSafeSameOriginMediaUrl(
        item.dataset.mediaPoster || "",
        window.location.href,
        window.location.origin,
      );
      if (safePoster) video.poster = safePoster;
      lbStage.append(video);
    } else {
      const img = document.createElement("img");
      img.src = safeUrl;
      img.alt = item.getAttribute("aria-label") || "Registro do Hallel";
      img.className = "hallel-lb__media";
      lbStage.append(img);
    }

    if (lbCounter) {
      lbCounter.textContent = formatCounter(currentIndex, mediaButtons.length);
    }

    if (!lightbox.open) lightbox.showModal();
  }

  function stepLightbox(delta: number): void {
    const nextIdx = getNextLightboxIndex(
      currentIndex,
      delta,
      mediaButtons.length,
    );
    if (nextIdx >= 0) renderLightboxItem(nextIdx);
  }

  function closeLightbox(): void {
    lightbox?.close();
  }

  mediaButtons.forEach((button, index) => {
    button.addEventListener("click", () => {
      opener = button;
      renderLightboxItem(index);
    });
  });

  lbClose?.addEventListener("click", closeLightbox);
  lbPrev?.addEventListener("click", () => stepLightbox(-1));
  lbNext?.addEventListener("click", () => stepLightbox(1));

  if (lightbox) {
    lightbox.addEventListener("close", () => {
      lbStage?.replaceChildren();
      opener?.focus();
    });

    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (event) => {
      if (!lightbox.open) return;

      if (event.key === "Tab") {
        const focusable = [
          ...lightbox.querySelectorAll<HTMLElement>(
            'button:not([hidden]), video[controls], [tabindex="0"]',
          ),
        ];
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
        return;
      }

      if (event.target instanceof HTMLVideoElement) return;
      if (event.key === "ArrowRight") stepLightbox(1);
      if (event.key === "ArrowLeft") stepLightbox(-1);
    });
  }
}
