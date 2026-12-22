import { describe, expect, it } from "vitest";
import type { AuditLogView } from "@/modules/publishing/service";
import { formatAuditActivity } from "./activity-format";

function makeLog(overrides: Partial<AuditLogView>): AuditLogView {
  return {
    id: "log-1",
    actorId: "u-1",
    actorName: "Rafael",
    action: "content_block.update",
    entityType: "content_block",
    entityId: "caminho.hero",
    requestId: "req-1",
    metadata: {},
    createdAt: "2026-12-22T12:00:00.000Z",
    ...overrides,
  };
}

describe("formatAuditActivity", () => {
  it("formats content_block updates with human page and block names", () => {
    const formatted = formatAuditActivity(
      makeLog({
        action: "content_block.update",
        entityType: "content_block",
        entityId: "caminho.hero",
        metadata: { pageKey: "caminho", blockKey: "hero" },
      }),
    );

    expect(formatted.title).toBe("Caminho de São José · Capa da Página");
    expect(formatted.subtitle).toBe("Página editada · Rafael");
    expect(formatted.href).toBe("/paginas/caminho");
    expect(formatted.tone).toBe("blue");
  });

  it("formats content_block rollback parsing entityId when metadata is sparse", () => {
    const formatted = formatAuditActivity(
      makeLog({
        action: "content_block.rollback",
        entityType: "content_block",
        entityId: "home.programacao",
        metadata: {},
      }),
    );

    expect(formatted.title).toBe("Página Inicial · Programação e Casa");
    expect(formatted.subtitle).toBe("Versão restaurada · Rafael");
    expect(formatted.href).toBe("/paginas/home");
  });

  it("formats event, ad, media, and publish logs with resolved target labels", () => {
    const evt = formatAuditActivity(
      makeLog({
        action: "event.update",
        entityType: "event",
        entityId: "evt-123",
        targetLabel: "Hallel 2026",
        targetHref: "/eventos/evt-123",
      }),
    );
    expect(evt.title).toBe("Evento: Hallel 2026");
    expect(evt.subtitle).toBe("Evento editado · Rafael");
    expect(evt.href).toBe("/eventos/evt-123");

    const ad = formatAuditActivity(
      makeLog({
        action: "ad.toggle_visibility",
        entityType: "ad_slot",
        entityId: "ad-leaderboard-retiros",
        targetLabel: "Superbanner Retiros",
      }),
    );
    expect(ad.title).toBe("Anúncio: Superbanner Retiros");
    expect(ad.subtitle).toBe("Visibilidade alterada · Rafael");
    expect(ad.href).toBe("/anuncios");

    const media = formatAuditActivity(
      makeLog({
        action: "media.confirm",
        entityType: "media",
        entityId: "media-1",
        targetLabel: "Banner Principal",
      }),
    );
    expect(media.title).toBe("Mídia: Banner Principal");
    expect(media.subtitle).toBe("Arquivo enviado · Rafael");

    const pub = formatAuditActivity(
      makeLog({
        action: "site.publish.triggered",
        entityType: "publish",
        entityId: "job-1",
        metadata: { changesCount: 3 },
      }),
    );
    expect(pub.title).toBe("Publicação no site");
    expect(pub.subtitle).toBe("3 alterações · Rafael");
  });
});
