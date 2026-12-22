import { describe, expect, it } from "vitest";
import {
  getNextLightboxIndex,
  isSafeSameOriginMediaUrl,
  pickMorphIconIndex,
} from "./hallel-gallery";

describe("hallel-gallery pure helpers", () => {
  it("wraps lightbox index circularly and handles empty lists", () => {
    expect(getNextLightboxIndex(0, 1, 7)).toBe(1);
    expect(getNextLightboxIndex(6, 1, 7)).toBe(0);
    expect(getNextLightboxIndex(0, -1, 7)).toBe(6);
    expect(getNextLightboxIndex(1, -3, 7)).toBe(5);
    expect(getNextLightboxIndex(0, 1, 0)).toBe(-1);
  });

  it("picks deterministic non-adjacent icon indices and handles empty icon list", () => {
    expect(pickMorphIconIndex(0, 0)).toBe(-1);
    const seq = [0, 1, 2, 3, 4, 5].map((i) => pickMorphIconIndex(i, 6));
    expect(seq.every((idx) => idx >= 0 && idx < 6)).toBe(true);
    for (let i = 1; i < seq.length; i++) {
      expect(seq[i]).not.toBe(seq[i - 1]);
    }
  });

  it("accepts safe same-origin and allowlisted HTTPS media URLs while blocking untrusted origins", () => {
    const base = "http://127.0.0.1:4321/hallel.html";
    const origin = "http://127.0.0.1:4321";

    expect(
      isSafeSameOriginMediaUrl("/media/videos/hallel-lual.mp4", base, origin),
    ).toBe("http://127.0.0.1:4321/media/videos/hallel-lual.mp4");
    expect(
      isSafeSameOriginMediaUrl(
        "https://res.cloudinary.com/demo/image/upload/missao-servos/hallel/foto.webp",
        base,
        origin,
      ),
    ).toBe(
      "https://res.cloudinary.com/demo/image/upload/missao-servos/hallel/foto.webp",
    );
    expect(
      isSafeSameOriginMediaUrl(
        "https://media.servosdoespiritosanto.com/cessao/auditorio.webp",
        base,
        origin,
      ),
    ).toBe("https://media.servosdoespiritosanto.com/cessao/auditorio.webp");
    expect(
      isSafeSameOriginMediaUrl(
        "http://res.cloudinary.com/demo/image/upload/foto.webp",
        base,
        origin,
      ),
    ).toBeNull();
    expect(
      isSafeSameOriginMediaUrl(
        "https://user:pass@res.cloudinary.com/demo/foto.webp",
        base,
        origin,
      ),
    ).toBeNull();
    expect(
      isSafeSameOriginMediaUrl("https://evil.example/a.jpg", base, origin),
    ).toBeNull();
    expect(
      isSafeSameOriginMediaUrl("javascript:alert(1)", base, origin),
    ).toBeNull();
    expect(isSafeSameOriginMediaUrl("   ", base, origin)).toBeNull();
  });
});
