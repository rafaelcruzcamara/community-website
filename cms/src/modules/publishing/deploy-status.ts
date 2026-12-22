export type DeployPropagationState =
  | "idle"
  | "publishing"
  | "live"
  | "failed"
  | "timeout";

export interface DeployStatusView {
  state: DeployPropagationState;
  jobId: string | null;
  triggeredAt: string | null;
  liveBuiltAt: string | null;
  checkedAt: string;
  estimated: boolean;
}

export interface DeployStatusJobInput {
  id: string;
  status: string;
  createdAt: string;
  completedAt: string | null;
}

export const ESTIMATED_FALLBACK_DEPLOY_MS = 90_000;
export const MAX_DEPLOY_WAIT_MS = 6 * 60_000;
export const CLOCK_SKEW_TOLERANCE_MS = 5_000;
export const PROBE_TIMEOUT_MS = 4_000;
export const IN_FLIGHT_CACHE_TTL_MS = 4_000;

const confirmedLiveJobs = new Map<string, string>();
const recentProbeCache = new Map<
  string,
  { expiresAt: number; result: DeployStatusView }
>();

export function resetDeployStatusCacheForTests(): void {
  confirmedLiveJobs.clear();
  recentProbeCache.clear();
}

export async function resolveDeployStatus(input: {
  lastJob: DeployStatusJobInput | null;
  sitePublicUrl: string | null;
  fetchImpl?: typeof fetch;
  now?: Date;
  bypassCache?: boolean;
}): Promise<DeployStatusView> {
  const now = input.now ?? new Date();
  const checkedAt = now.toISOString();
  const { lastJob, sitePublicUrl } = input;

  if (!lastJob) {
    return {
      state: "idle",
      jobId: null,
      triggeredAt: null,
      liveBuiltAt: null,
      checkedAt,
      estimated: false,
    };
  }

  if (lastJob.status === "failed") {
    return {
      state: "failed",
      jobId: lastJob.id,
      triggeredAt: lastJob.createdAt,
      liveBuiltAt: null,
      checkedAt,
      estimated: false,
    };
  }

  if (lastJob.status === "queued") {
    return {
      state: "publishing",
      jobId: lastJob.id,
      triggeredAt: lastJob.createdAt,
      liveBuiltAt: null,
      checkedAt,
      estimated: !sitePublicUrl,
    };
  }

  const cachedLiveStamp = confirmedLiveJobs.get(lastJob.id);
  if (cachedLiveStamp) {
    return {
      state: "live",
      jobId: lastJob.id,
      triggeredAt: lastJob.createdAt,
      liveBuiltAt: cachedLiveStamp,
      checkedAt,
      estimated: false,
    };
  }

  const jobMs = Date.parse(lastJob.createdAt);
  const ageMs = Number.isFinite(jobMs) ? now.getTime() - jobMs : 0;

  if (!sitePublicUrl) {
    if (ageMs >= 0 && ageMs < ESTIMATED_FALLBACK_DEPLOY_MS) {
      return {
        state: "publishing",
        jobId: lastJob.id,
        triggeredAt: lastJob.createdAt,
        liveBuiltAt: null,
        checkedAt,
        estimated: true,
      };
    }

    return {
      state: "live",
      jobId: lastJob.id,
      triggeredAt: lastJob.createdAt,
      liveBuiltAt: lastJob.completedAt ?? lastJob.createdAt,
      checkedAt,
      estimated: true,
    };
  }

  const cacheKey = `${lastJob.id}:${sitePublicUrl}`;
  if (!input.bypassCache) {
    const cached = recentProbeCache.get(cacheKey);
    if (cached && cached.expiresAt > now.getTime()) {
      return {
        ...cached.result,
        checkedAt,
      };
    }
  }

  const fetchImpl = input.fetchImpl ?? fetch;
  let liveStamp: string | null = null;

  try {
    const probeUrl = new URL(`/cms-build.json?t=${now.getTime()}`, sitePublicUrl)
      .href;
    const response = await fetchImpl(probeUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });

    if (response.ok) {
      const payload = (await response.json()) as {
        mode?: string;
        generatedAt?: string | null;
      };
      const candidate = payload.mode === "remote" ? payload.generatedAt : null;
      if (typeof candidate === "string" && !Number.isNaN(Date.parse(candidate))) {
        liveStamp = candidate;
      }
    }
  } catch {
    // Transitório (deploy em andamento, timeout de probe ou site ainda sem cms-build.json)
    liveStamp = null;
  }

  if (
    liveStamp &&
    Number.isFinite(jobMs) &&
    Date.parse(liveStamp) >= jobMs - CLOCK_SKEW_TOLERANCE_MS
  ) {
    confirmedLiveJobs.set(lastJob.id, liveStamp);
    recentProbeCache.delete(cacheKey);
    return {
      state: "live",
      jobId: lastJob.id,
      triggeredAt: lastJob.createdAt,
      liveBuiltAt: liveStamp,
      checkedAt,
      estimated: false,
    };
  }

  const result: DeployStatusView = {
    state: ageMs >= MAX_DEPLOY_WAIT_MS ? "timeout" : "publishing",
    jobId: lastJob.id,
    triggeredAt: lastJob.createdAt,
    liveBuiltAt: liveStamp,
    checkedAt,
    estimated: false,
  };

  recentProbeCache.set(cacheKey, {
    expiresAt: now.getTime() + IN_FLIGHT_CACHE_TTL_MS,
    result,
  });

  return result;
}
