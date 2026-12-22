import { eq } from "drizzle-orm";
import { loadCmsEnvFile } from "../lib/load-env";
import { closeDb, getDb } from "./index";

loadCmsEnvFile();
import { adSlots, contentBlocks, mediaAssets, users } from "./schema";
import {
  DEFAULT_MEDIA_BASE_URL,
  SEED_OWNER_ID,
  buildSeedAdSlots,
  buildSeedContentBlocks,
  buildSeedMediaAssets,
} from "./seed-data";

function resolveOwnerEmail(): string {
  const raw = process.env.OWNER_BOOTSTRAP_EMAIL?.trim();
  if (raw) return raw.toLowerCase();
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "OWNER_BOOTSTRAP_EMAIL é obrigatório para executar o seed em produção.",
    );
  }
  return "owner@servosdoespiritosanto.local";
}

async function runSeed(): Promise<void> {
  const mediaBaseUrl =
    process.env.R2_PUBLIC_BASE_URL?.trim() || DEFAULT_MEDIA_BASE_URL;
  const ownerEmail = resolveOwnerEmail();

  const seedMedia = buildSeedMediaAssets(mediaBaseUrl);
  const seedBlocks = buildSeedContentBlocks(mediaBaseUrl);
  const seedAds = buildSeedAdSlots();

  const db = getDb();
  const now = new Date();

  await db.transaction(async (tx) => {
    // 1. Usuário owner inicial (SEM senha hardcoded — acesso via convite/bootstrap na T-06).
    await tx
      .insert(users)
      .values({
        id: SEED_OWNER_ID,
        email: ownerEmail,
        name: "Responsável Missão Servos",
        emailVerified: false,
        role: "owner",
        isActive: true,
      })
      .onConflictDoNothing();

    const [ownerRow] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, ownerEmail))
      .limit(1);

    const ownerId = ownerRow?.id ?? SEED_OWNER_ID;

    // 2. Assets de mídia dos 4 anúncios base.
    for (const asset of seedMedia) {
      await tx
        .insert(mediaAssets)
        .values({
          id: asset.id,
          storageKey: asset.storageKey,
          publicUrl: asset.publicUrl,
          folder: asset.folder,
          kind: asset.kind,
          mimeType: asset.mimeType,
          sizeBytes: asset.sizeBytes,
          width: asset.width,
          height: asset.height,
          durationMs: asset.durationMs,
          altDefault: asset.altDefault,
          status: asset.status,
          uploadedBy: ownerId,
        })
        .onConflictDoNothing();
    }

    // 3. Blocos de conteúdo das 9 páginas + site (validados por PublicBootstrapSchema).
    for (const block of seedBlocks) {
      await tx
        .insert(contentBlocks)
        .values({
          pageKey: block.pageKey,
          blockKey: block.blockKey,
          schemaVersion: block.schemaVersion,
          draftData: block.data,
          publishedData: block.data,
          hasUnpublishedChanges: false,
          updatedBy: ownerId,
          publishedAt: now,
        })
        .onConflictDoNothing();
    }

    // 4. Os 4 ad_slots iniciais da Home.
    for (const slot of seedAds) {
      await tx
        .insert(adSlots)
        .values({
          id: slot.id,
          pageKey: slot.pageKey,
          label: slot.label,
          format: slot.format,
          draftIsVisible: slot.isVisible,
          publishedIsVisible: slot.isVisible,
          draftMediaId: slot.mediaId,
          publishedMediaId: slot.mediaId,
          draftAlt: slot.alt,
          publishedAlt: slot.alt,
          draftAriaLabel: slot.ariaLabel,
          publishedAriaLabel: slot.ariaLabel,
          draftHref: slot.href,
          publishedHref: slot.href,
          draftExternal: slot.external,
          publishedExternal: slot.external,
          draftObjectPosition: slot.objectPosition,
          publishedObjectPosition: slot.objectPosition,
          hasUnpublishedChanges: false,
          updatedBy: ownerId,
        })
        .onConflictDoNothing();
    }
  });

  console.log(
    JSON.stringify({
      event: "db.seed.complete",
      mediaCount: seedMedia.length,
      blocksCount: seedBlocks.length,
      adsCount: seedAds.length,
      timestamp: new Date().toISOString(),
    }),
  );
}

runSeed()
  .catch((error: unknown) => {
    console.error(
      JSON.stringify({
        event: "db.seed.failed",
        errorName: error instanceof Error ? error.name : "UnknownError",
        message: error instanceof Error ? error.message : "Erro desconhecido",
        timestamp: new Date().toISOString(),
      }),
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
