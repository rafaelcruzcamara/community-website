export function initializeCessaoGallery() {
  const filterBtns = [
    ...document.querySelectorAll<HTMLButtonElement>(".filter-btn"),
  ];
  const galleryItems = [
    ...document.querySelectorAll<HTMLElement>(".gallery-item"),
  ];
  const lightbox = document.getElementById(
    "lightbox",
  ) as HTMLDialogElement | null;
  const lbContent = document.getElementById("lb-content");
  const btnClose = document.getElementById("lb-close");
  const btnNext = document.getElementById("lb-next");
  const btnPrev = document.getElementById("lb-prev");

  let currentFilteredItems = [...galleryItems];
  let currentIndex = 0;
  let opener: HTMLElement | null = null;

  filterBtns.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.classList.contains("active")));
    btn.addEventListener("click", () => {
      filterBtns.forEach((other) => {
        other.classList.remove("active");
        other.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");

      const filterValue = btn.getAttribute("data-filter") || "all";
      currentFilteredItems = [];

      galleryItems.forEach((item) => {
        if (filterValue === "all" || item.classList.contains(filterValue)) {
          item.classList.remove("hide");
          currentFilteredItems.push(item);
        } else {
          item.classList.add("hide");
        }
      });
    });
  });

  function openLightbox(index: number) {
    if (!lightbox || !lbContent) return;

    currentIndex = index;
    const item = currentFilteredItems[currentIndex];
    if (!item) return;

    const src = item.getAttribute("data-src");
    const type = item.getAttribute("data-type");
    if (!src) return;

    lbContent.replaceChildren();
    let url: URL;
    try {
      url = new URL(src, window.location.href);
    } catch {
      return;
    }

    if (
      url.origin !== window.location.origin ||
      !["http:", "https:"].includes(url.protocol)
    ) {
      return;
    }

    if (type === "image") {
      const image = document.createElement("img");
      image.src = url.href;
      image.alt =
        item.querySelector("img")?.alt ||
        item.querySelector(".overlay")?.textContent?.trim() ||
        "Galeria";
      lbContent.append(image);
    } else if (type === "video") {
      const video = document.createElement("video");
      video.src = url.href;
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      lbContent.append(video);
    } else {
      return;
    }

    if (!lightbox.open) lightbox.showModal();
  }

  function closeLightbox() {
    lightbox?.close();
  }

  function nextMedia() {
    if (currentFilteredItems.length === 0) return;
    openLightbox((currentIndex + 1) % currentFilteredItems.length);
  }

  function prevMedia() {
    if (currentFilteredItems.length === 0) return;
    openLightbox(
      (currentIndex - 1 + currentFilteredItems.length) %
        currentFilteredItems.length,
    );
  }

  galleryItems.forEach((item) => {
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    item.setAttribute("aria-haspopup", "dialog");
    item.setAttribute(
      "aria-label",
      `Abrir: ${item.querySelector(".overlay")?.textContent?.trim() || "mídia"}`,
    );

    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        item.click();
      }
    });

    item.addEventListener("click", () => {
      const index = currentFilteredItems.indexOf(item);
      opener = item;
      if (index > -1) openLightbox(index);
    });
  });

  if (lightbox && lbContent) {
    lightbox.addEventListener("close", () => {
      lbContent.replaceChildren();
      opener?.focus();
    });

    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox || event.target === lbContent) {
        closeLightbox();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!lightbox.open) return;

      if (event.key === "Tab") {
        const focusable = [
          ...lightbox.querySelectorAll<HTMLElement>(
            'button, video[controls], [tabindex="0"]',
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
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowRight") nextMedia();
      if (event.key === "ArrowLeft") prevMedia();
    });
  }

  btnClose?.addEventListener("click", closeLightbox);
  btnNext?.addEventListener("click", nextMedia);
  btnPrev?.addEventListener("click", prevMedia);
}
