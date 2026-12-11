export function initializeVisibleVideos() {
  const videos = [
    ...document.querySelectorAll<HTMLVideoElement>(
      "video[data-autoplay-when-visible]",
    ),
  ];
  if (videos.length === 0 || !("IntersectionObserver" in window)) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting && !reducedMotion.matches) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    },
    { rootMargin: "100px 0px", threshold: 0.25 },
  );

  videos.forEach((video) => observer.observe(video));
}
