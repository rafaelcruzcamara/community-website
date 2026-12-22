import { PAGE_CATALOG } from "@/components/editor/block-catalog";
import type { GlassIconTone } from "@/components/ui/glass-icon";
import type { AuditLogView } from "@/modules/publishing/service";

export type ActivityKind =
  | "page"
  | "event"
  | "ad"
  | "media"
  | "publish"
  | "team";

export interface FormattedActivity {
  title: string;
  subtitle: string;
  href: string | null;
  tone: GlassIconTone;
  kind: ActivityKind;
}

const ACTION_VERBS: Record<string, string> = {
  "site.publish.started": "Publicação iniciada",
  "site.publish.triggered": "Site atualizado",
  "site.publish.failed": "Falha ao publicar",
  "ad.toggle_visibility": "Visibilidade alterada",
  "ad.update": "Anúncio editado",
  "ad.publish": "Anúncios publicados",
  "content_block.update": "Página editada",
  "content_block.rollback": "Versão restaurada",
  "content_block.publish": "Blocos publicados",
  "event.create": "Evento criado",
  "event.update": "Evento editado",
  "event.publish": "Evento publicado",
  "event.archive": "Evento arquivado",
  "event.delete": "Evento removido",
  "media.confirm": "Arquivo enviado",
  "media.delete": "Arquivo removido",
  "media.migration.sync": "Mídias sincronizadas",
  "invitation.create": "Convite enviado",
  "invitation.revoke": "Convite revogado",
  "invitation.accept": "Convite aceito",
  "invitation.bootstrap_owner": "Convite inicial gerado",
  "user.update": "Equipe atualizada",
};

function readMetaString(
  metadata: Record<string, unknown> | undefined,
  key: string,
): string | null {
  const value = metadata?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readMetaNumber(
  metadata: Record<string, unknown> | undefined,
  key: string,
): number | null {
  const value = metadata?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function formatBlockTitle(
  pageKey: string | null,
  blockKey: string | null,
): string {
  if (!pageKey) return "Conteúdo do site";
  const pageMeta = PAGE_CATALOG[pageKey as keyof typeof PAGE_CATALOG];
  const pageLabel = pageMeta?.label ?? pageKey;
  if (!blockKey) return pageLabel;
  const blockLabel = pageMeta?.blockLabels[blockKey] ?? blockKey;
  return `${pageLabel} · ${blockLabel}`;
}

export function formatAuditActivity(log: AuditLogView): FormattedActivity {
  const actor = log.actorName?.trim() || "Sistema";
  const verb = ACTION_VERBS[log.action] ?? log.action;
  const targetLabel = log.targetLabel?.trim() || null;

  if (log.entityType === "content_block") {
    const metaPage = readMetaString(log.metadata, "pageKey");
    const metaBlock = readMetaString(log.metadata, "blockKey");
    let pageKey = metaPage;
    let blockKey = metaBlock;

    if (!pageKey && log.entityId && log.entityId !== "all") {
      const [parsedPage, ...rest] = log.entityId.split(".");
      if (parsedPage) pageKey = parsedPage;
      if (!blockKey && rest.length > 0) blockKey = rest.join(".");
    }

    const title =
      targetLabel ??
      (log.entityId === "all"
        ? "Blocos de páginas"
        : formatBlockTitle(pageKey, blockKey));

    return {
      title,
      subtitle: `${verb} · ${actor}`,
      href:
        log.targetHref ??
        (pageKey && pageKey in PAGE_CATALOG ? `/paginas/${pageKey}` : "/paginas"),
      tone: "blue",
      kind: "page",
    };
  }

  if (log.entityType === "event") {
    const slug = readMetaString(log.metadata, "slug");
    const fallbackName = slug ?? "Evento";
    const title = `Evento: ${targetLabel ?? fallbackName}`;
    const isDeleted = log.action === "event.delete";

    return {
      title,
      subtitle: `${verb} · ${actor}`,
      href: log.targetHref ?? (isDeleted ? "/eventos" : `/eventos/${log.entityId}`),
      tone: isDeleted ? "coral" : "gold",
      kind: "event",
    };
  }

  if (log.entityType === "ad_slot") {
    const title =
      log.entityId === "all"
        ? "Anúncios do site"
        : `Anúncio: ${targetLabel ?? log.entityId}`;

    return {
      title,
      subtitle: `${verb} · ${actor}`,
      href: log.targetHref ?? "/anuncios",
      tone: "coral",
      kind: "ad",
    };
  }

  if (log.entityType === "media") {
    const title = targetLabel
      ? `Mídia: ${targetLabel}`
      : log.action === "media.migration.sync"
        ? "Biblioteca de mídia"
        : "Arquivo de mídia";

    return {
      title,
      subtitle: `${verb} · ${actor}`,
      href: log.targetHref ?? "/midia",
      tone: "violet",
      kind: "media",
    };
  }

  if (log.entityType === "publish") {
    const changesCount = readMetaNumber(log.metadata, "changesCount");
    const changesDetail =
      changesCount !== null && changesCount > 0
        ? `${changesCount} ${changesCount === 1 ? "alteração" : "alterações"}`
        : verb;

    return {
      title:
        log.action === "site.publish.failed"
          ? "Falha na publicação"
          : "Publicação no site",
      subtitle: `${changesDetail} · ${actor}`,
      href: log.targetHref ?? "/historico",
      tone: log.action === "site.publish.failed" ? "coral" : "emerald",
      kind: "publish",
    };
  }

  return {
    title: targetLabel ?? verb,
    subtitle: `${verb} · ${actor}`,
    href: log.targetHref ?? "/equipe",
    tone: "emerald",
    kind: "team",
  };
}
