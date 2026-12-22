import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ESTIMATED_FALLBACK_DEPLOY_MS,
  MAX_DEPLOY_WAIT_MS,
  resetDeployStatusCacheForTests,
  resolveDeployStatus,
  type DeployStatusJobInput,
} from "./deploy-status";

function makeJob(overrides: Partial<DeployStatusJobInput> = {}): DeployStatusJobInput {
  return {
    id: "job-1",
    status: "triggered",
    createdAt: "2026-12-22T12:00:00.000Z",
    completedAt: "2026-12-22T12:00:02.000Z",
    ...overrides,
  };
}

describe("deploy propagation status resolver", () => {
  beforeEach(() => {
    resetDeployStatusCacheForTests();
  });

  it("returns idle when no publish job exists", async () => {
    const result = await resolveDeployStatus({
      lastJob: null,
      sitePublicUrl: "https://missao-servos-teste.pages.dev",
    });
    expect(result.state).toBe("idle");
    expect(result.jobId).toBeNull();
  });

  it("does not confirm CMS publication from a site built with local content", async () => {
    const result = await resolveDeployStatus({
      lastJob: makeJob(),
      sitePublicUrl: "https://example.org",
      now: new Date("2026-12-22T12:01:00Z"),
      fetchImpl: vi.fn().mockResolvedValue(Response.json({
        mode: "local", generatedAt: null, builtAt: "2026-12-22T12:00:30Z",
      })),
    });
    expect(result.state).toBe("publishing");
  });

  it("returns failed and queued states directly from job status", async () => {
    const failed = await resolveDeployStatus({
      lastJob: makeJob({ status: "failed" }),
      sitePublicUrl: "https://missao-servos-teste.pages.dev",
    });
    expect(failed.state).toBe("failed");

    const queued = await resolveDeployStatus({
      lastJob: makeJob({ status: "queued" }),
      sitePublicUrl: "https://missao-servos-teste.pages.dev",
    });
    expect(queued.state).toBe("publishing");
  });

  it("confirms live only when remote cms-build.json timestamp is at or after job creation", async () => {
    const fetchOld = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          mode: "remote",
          generatedAt: "2026-12-22T11:55:00.000Z",
          builtAt: "2026-12-22T11:55:30.000Z",
        }),
        { status: 200 },
      ),
    );

    const pending = await resolveDeployStatus({
      lastJob: makeJob(),
      sitePublicUrl: "https://missao-servos-teste.pages.dev",
      fetchImpl: fetchOld,
      now: new Date("2026-12-22T12:00:30.000Z"),
    });
    expect(pending.state).toBe("publishing");
    expect(pending.estimated).toBe(false);

    // Within 4s cache TTL, does not probe again
    const cached = await resolveDeployStatus({
      lastJob: makeJob(),
      sitePublicUrl: "https://missao-servos-teste.pages.dev",
      fetchImpl: fetchOld,
      now: new Date("2026-12-22T12:00:32.000Z"),
    });
    expect(cached.state).toBe("publishing");
    expect(fetchOld).toHaveBeenCalledTimes(1);

    const fetchNew = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          mode: "remote",
          generatedAt: "2026-12-22T12:01:10.000Z",
          builtAt: "2026-12-22T12:01:25.000Z",
        }),
        { status: 200 },
      ),
    );

    const live = await resolveDeployStatus({
      lastJob: makeJob(),
      sitePublicUrl: "https://missao-servos-teste.pages.dev",
      fetchImpl: fetchNew,
      now: new Date("2026-12-22T12:01:30.000Z"),
      bypassCache: true,
    });
    expect(live.state).toBe("live");
    expect(live.liveBuiltAt).toBe("2026-12-22T12:01:10.000Z");

    // Confirmed live job stays cached without re-fetching
    const cachedLive = await resolveDeployStatus({
      lastJob: makeJob(),
      sitePublicUrl: "https://missao-servos-teste.pages.dev",
      fetchImpl: fetchNew,
      now: new Date("2026-12-22T12:10:00.000Z"),
    });
    expect(cachedLive.state).toBe("live");
    expect(fetchNew).toHaveBeenCalledTimes(1);
  });

  it("handles 404 or network failure during deploy window and times out after 6 minutes", async () => {
    const fetch404 = vi
      .fn()
      .mockResolvedValue(new Response("Not found", { status: 404 }));

    const duringWindow = await resolveDeployStatus({
      lastJob: makeJob(),
      sitePublicUrl: "https://missao-servos-teste.pages.dev",
      fetchImpl: fetch404,
      now: new Date("2026-12-22T12:01:00.000Z"),
    });
    expect(duringWindow.state).toBe("publishing");

    const fetchError = vi.fn().mockRejectedValue(new Error("network down"));
    const timedOut = await resolveDeployStatus({
      lastJob: makeJob({ id: "job-timeout" }),
      sitePublicUrl: "https://missao-servos-teste.pages.dev",
      fetchImpl: fetchError,
      now: new Date(Date.parse("2026-12-22T12:00:00.000Z") + MAX_DEPLOY_WAIT_MS + 1_000),
    });
    expect(timedOut.state).toBe("timeout");
  });

  it("uses estimated 90s fallback when SITE_PUBLIC_URL is not configured", async () => {
    const jobMs = Date.parse("2026-12-22T12:00:00.000Z");
    const publishing = await resolveDeployStatus({
      lastJob: makeJob({ id: "job-est" }),
      sitePublicUrl: null,
      now: new Date(jobMs + 20_000),
    });
    expect(publishing.state).toBe("publishing");
    expect(publishing.estimated).toBe(true);

    const live = await resolveDeployStatus({
      lastJob: makeJob({ id: "job-est" }),
      sitePublicUrl: null,
      now: new Date(jobMs + ESTIMATED_FALLBACK_DEPLOY_MS + 5_000),
    });
    expect(live.state).toBe("live");
    expect(live.estimated).toBe(true);
  });
});
