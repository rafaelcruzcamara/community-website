import crypto from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import type { CmsDatabase } from "@/db";
import { adSlots, events } from "@/db/schema";
import { AppApiError } from "@/lib/api-error";
import { getCronEnv } from "@/lib/env";
import { toCuiabaDateKey } from "@/modules/events/dates";
import { publishSite, type PublishSiteResult } from "./service";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function verifyCronBearerToken(
  authHeader: string | null,
  expectedSecret: string,
): boolean {
  if (!authHeader || !expectedSecret) return false;
  if (!authHeader.startsWith("Bearer ")) return false;
  const provided = authHeader.slice("Bearer ".length).trim();
  if (!provided) return false;

  const providedDigest = crypto.createHash("sha256").update(provided).digest();
  const expectedDigest = crypto
    .createHash("sha256")
    .update(expectedSecret)
    .digest();

  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

export function isTimestampWithinWindow(
  value: Date | null,
  now: Date,
  _windowMs: number = ONE_DAY_MS,
): boolean {
  if (!value || Number.isNaN(value.getTime())) return false;

  const valueKey = toCuiabaDateKey(value);
  const yesterdayKey = toCuiabaDateKey(new Date(now.getTime() - ONE_DAY_MS));
  const todayKey = toCuiabaDateKey(now);

  return valueKey === yesterdayKey || valueKey === todayKey;
}

export async function findScheduledTransitions(
  db: CmsDatabase,
  now: Date = new Date(),
): Promise<{
  transitionsCount: number;
  adIds: string[];
  eventIds: string[];
}> {
  const [adRows, eventRows] = await Promise.all([
    db
      .select({
        id: adSlots.id,
        publishedStartsAt: adSlots.publishedStartsAt,
        publishedEndsAt: adSlots.publishedEndsAt,
      })
      .from(adSlots)
      .where(eq(adSlots.publishedIsVisible, true)),
    db
      .select({
        id: events.id,
        displayStartsAt: events.displayStartsAt,
        displayEndsAt: events.displayEndsAt,
        registrationStartsAt: events.registrationStartsAt,
        registrationEndsAt: events.registrationEndsAt,
      })
      .from(events)
      .where(and(eq(events.status, "published"), isNull(events.deletedAt))),
  ]);

  const adIds: string[] = [];
  for (const ad of adRows) {
    if (
      isTimestampWithinWindow(ad.publishedStartsAt, now) ||
      isTimestampWithinWindow(ad.publishedEndsAt, now)
    ) {
      adIds.push(ad.id);
    }
  }

  const eventIds: string[] = [];
  for (const event of eventRows) {
    if (
      isTimestampWithinWindow(event.displayStartsAt, now) ||
      isTimestampWithinWindow(event.displayEndsAt, now) ||
      isTimestampWithinWindow(event.registrationStartsAt, now) ||
      isTimestampWithinWindow(event.registrationEndsAt, now)
    ) {
      eventIds.push(event.id);
    }
  }

  return {
    transitionsCount: adIds.length + eventIds.length,
    adIds,
    eventIds,
  };
}

export type ScheduledPublishCronResult =
  | {
      triggered: false;
      transitionsCount: 0;
      reason: "no_scheduled_transitions";
    }
  | ({
      triggered: true;
      transitionsCount: number;
    } & PublishSiteResult);

export async function runScheduledPublishCron(
  db: CmsDatabase,
  input: {
    authHeader: string | null;
    expectedSecret?: string;
    requestId: string;
    now?: Date;
    deployHookUrl?: string;
    fetchImpl?: typeof fetch;
  },
): Promise<ScheduledPublishCronResult> {
  let expectedSecret: string;
  try {
    expectedSecret = input.expectedSecret ?? getCronEnv().CRON_SECRET;
  } catch {
    throw new AppApiError(
      "UNAUTHENTICATED",
      "Credencial de agendamento não configurada.",
    );
  }

  if (!verifyCronBearerToken(input.authHeader, expectedSecret)) {
    throw new AppApiError(
      "UNAUTHENTICATED",
      "Credencial de agendamento inválida.",
    );
  }

  const now = input.now ?? new Date();
  const transitions = await findScheduledTransitions(db, now);
  if (transitions.transitionsCount === 0) {
    return {
      triggered: false,
      transitionsCount: 0,
      reason: "no_scheduled_transitions",
    };
  }

  const result = await publishSite(db, {
    actorId: null,
    triggerSource: "cron",
    promoteDrafts: false,
    requestId: input.requestId,
    idempotencyKey: `cron-${toCuiabaDateKey(now)}`,
    deployHookUrl: input.deployHookUrl,
    fetchImpl: input.fetchImpl,
    now,
  });

  return {
    triggered: true,
    transitionsCount: transitions.transitionsCount,
    ...result,
  };
}
