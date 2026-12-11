import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getAllEvents,
  getEvents,
  getPublishedEvents,
  getEventBySlug,
} from "./events";

const validEvent = {
  id: 12,
  name: "Encontro de Oração",
  slug: "encontro-de-oracao",
  starts_at: "2030-05-12T10:00:00-04:00",
  registration_url: "https://inscricoes.example.org/evento",
  cover_url: "/uploads/evento.jpg",
  is_featured: true,
  status: "published",
};

function mockResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("event API normalization", () => {
  it("maps valid events and preserves safe registration and image URLs", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(mockResponse({ events: [validEvent] })),
    );

    const [event] = await getAllEvents();

    expect(event).toMatchObject({
      id: "12",
      title: "Encontro de Oração",
      slug: "encontro-de-oracao",
      registrationUrl: "https://inscricoes.example.org/evento",
      cover: "https://cms-c5az.onrender.com/uploads/evento.jpg",
      featured: true,
    });
  });

  it("rejects unsafe external URLs and skips malformed rows", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockResponse([
          {
            ...validEvent,
            registration_url: "javascript:alert(1)",
            cover_url: "data:image/png;base64,AA",
          },
          null,
          { starts_at: 42 },
        ]),
      ),
    );

    const events = await getAllEvents();

    expect(events).toHaveLength(1);
    expect(events[0].registrationUrl).toBe("#");
    expect(events[0].cover).toBe("");
  });

  it("rejects HTTP errors, malformed payloads, and network failures instead of publishing empty data", async () => {
    const warning = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockResponse({}, 500))
      .mockResolvedValueOnce(mockResponse({ results: [] }))
      .mockRejectedValueOnce(new Error("network unavailable"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAllEvents()).rejects.toThrow("HTTP 500");
    await expect(getAllEvents()).rejects.toThrow("invalid-shape");
    await expect(getAllEvents()).rejects.toThrow("network");
    expect(warning).toHaveBeenCalledTimes(3);
  });

  it("keeps malformed dates empty and sorts those events after dated events", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockResponse([
          { ...validEvent, starts_at: "not-a-date" },
          {
            ...validEvent,
            id: 13,
            slug: "later",
            starts_at: "2030-05-12T10:00:00Z",
          },
        ]),
      ),
    );

    const events = await getEvents();

    expect(events).toHaveLength(2);
    expect(events.map((event) => event.slug)).toEqual([
      "later",
      "encontro-de-oracao",
    ]);
    expect(events[1].startsAt).toBe("");
  });

  it("accepts a legitimately empty agenda", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(mockResponse({ events: [] })),
    );
    await expect(getEvents()).resolves.toEqual([]);
  });

  it("distinguishes invalid JSON and timeouts without logging response data", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response("not-json", { status: 200 }))
        .mockRejectedValueOnce(
          new DOMException("private diagnostic", "TimeoutError"),
        ),
    );

    await expect(getAllEvents()).rejects.toThrow("invalid-json");
    await expect(getAllEvents()).rejects.toThrow("timeout");
    expect(log).toHaveBeenCalledWith(
      "Events API failed: invalid-json. Build cannot publish incomplete event data.",
      { durationMs: expect.any(Number) },
    );
    expect(log).toHaveBeenCalledWith(
      "Events API failed: timeout. Build cannot publish incomplete event data.",
      { durationMs: expect.any(Number) },
    );
    expect(JSON.stringify(log.mock.calls)).not.toContain("private diagnostic");
  });

  it("reports elapsed request time with the HTTP error category", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(performance, "now")
      .mockReturnValueOnce(100)
      .mockReturnValueOnce(350);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockResponse({}, 503)));

    await expect(getAllEvents()).rejects.toThrow("HTTP 503");
    expect(log).toHaveBeenCalledWith(
      "Events API failed: HTTP 503. Build cannot publish incomplete event data.",
      { durationMs: 250 },
    );
  });

  it("never publishes drafts or treats geographic state as publication status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockResponse([
          validEvent,
          { ...validEvent, id: 14, slug: "draft", status: "draft" },
          {
            ...validEvent,
            id: 15,
            slug: "missing-status",
            status: undefined,
            state: "MT",
          },
        ]),
      ),
    );
    expect((await getPublishedEvents()).map((event) => event.slug)).toEqual([
      validEvent.slug,
    ]);
    await expect(getEventBySlug("draft")).resolves.toBeUndefined();
  });

  it("respects visibility dates and rejects malformed display windows", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-05-12T16:00:00Z"));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockResponse([
          validEvent,
          { ...validEvent, slug: "future", display_starts_at: "2030-05-13" },
          { ...validEvent, slug: "past", display_ends_at: "2030-05-11" },
          { ...validEvent, slug: "invalid", display_starts_at: "invalid" },
          {
            ...validEvent,
            slug: "boundary",
            display_starts_at: "2030-05-12",
            display_ends_at: "2030-05-12",
          },
        ]),
      ),
    );
    expect((await getEvents()).map((event) => event.slug)).toEqual([
      validEvent.slug,
      "boundary",
    ]);
  });

  it("rejects colliding normalized slugs", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockResponse([
          { ...validEvent, slug: "São José" },
          { ...validEvent, slug: "sao-jose" },
        ]),
      ),
    );
    await expect(getAllEvents()).rejects.toThrow("duplicate-slug");
  });

  it("skips inverted time ranges and resolves image paths against the CMS", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockResponse([
          { ...validEvent, cover_url: "uploads/photo.jpg" },
          { ...validEvent, slug: "bad-range", ends_at: "2030-05-11" },
        ]),
      ),
    );
    const events = await getAllEvents();
    expect(events).toHaveLength(1);
    expect(events[0].cover).toBe(
      "https://cms-c5az.onrender.com/api/uploads/photo.jpg",
    );
  });
});
