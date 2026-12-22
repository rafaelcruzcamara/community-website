import {
  PublicAdSlotSchema,
  type AdFormat,
  type PublicAdSlot,
} from "@missao-servos/contracts";
import type { adSlots, mediaAssets } from "@/db/schema";
import { toCuiabaDateKey } from "@/modules/events/dates";

export function isAdSlotActiveAt(
  slot: {
    isVisible: boolean;
    startsAt: Date | null;
    endsAt: Date | null;
  },
  now: Date = new Date(),
): boolean {
  if (!slot.isVisible) return false;
  const todayKey = toCuiabaDateKey(now);
  if (slot.startsAt && todayKey < toCuiabaDateKey(slot.startsAt)) return false;
  if (slot.endsAt && todayKey > toCuiabaDateKey(slot.endsAt)) return false;
  return true;
}

export function toPublicAdSlot(
  row: typeof adSlots.$inferSelect,
  media: Pick<typeof mediaAssets.$inferSelect, "publicUrl" | "width" | "height">,
  now: Date = new Date(),
): PublicAdSlot {
  const visible = isAdSlotActiveAt(
    {
      isVisible: row.publishedIsVisible,
      startsAt: row.publishedStartsAt,
      endsAt: row.publishedEndsAt,
    },
    now,
  );

  return PublicAdSlotSchema.parse({
    id: row.id,
    format: row.format as AdFormat,
    visible,
    media: {
      src: media.publicUrl,
      ...(media.width ? { width: media.width } : {}),
      ...(media.height ? { height: media.height } : {}),
    },
    alt: row.publishedAlt,
    ariaLabel: row.publishedAriaLabel,
    href: (row.publishedHref).replace(/^\/?hallell\.html(?=[?#]|$)/i, "/hallel.html"),
    external: row.publishedExternal,
    objectPosition: row.publishedObjectPosition,
  });
}
