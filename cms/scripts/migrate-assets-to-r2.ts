import fs from "node:fs";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { eq } from "drizzle-orm";
import { closeDb, getDb } from "../src/db";
import { auditLogs, contentBlocks, mediaAssets, users } from "../src/db/schema";
import { SEED_OWNER_ID } from "../src/db/seed-data";
import { getOptionalCloudinaryEnv, getOptionalR2Env } from "../src/lib/env";
import { loadCmsEnvFile } from "../src/lib/load-env";
import {
  SITE_ASSET_MANIFEST,
  inspectSiteAsset,
  rewriteBlockMediaUrls,
  type InspectedSiteAsset,
  type MediaUrlReplacement,
} from "../src/modules/media/asset-manifest";
import {
  buildCloudinaryDeliveryUrl,
  buildCloudinaryPublicId,
  signCloudinaryParams,
} from "../src/modules/media/cloudinary";

loadCmsEnvFile();

const args = new Set(process.argv.slice(2));
const isDryRun = args.has("--dry-run");
const isLocalSync = args.has("--local-sync");

function resolveRepoRoot(): string {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, "site/src/assets/images"))) return cwd;
  return path.resolve(cwd, "..");
}

function buildReplacementMap(
  inspectedAssets: readonly InspectedSiteAsset[],
  publicUrlFor: (asset: InspectedSiteAsset) => string,
): Map<string, MediaUrlReplacement> {
  const map = new Map<string, MediaUrlReplacement>();
  for (const asset of inspectedAssets) {
    const replacement: MediaUrlReplacement = {
      url: publicUrlFor(asset),
      width: asset.width,
      height: asset.height,
    };
    map.set(asset.seedKey, replacement);
    map.set(asset.storageKey, replacement);
    map.set(`${asset.baseStorageKey}.webp`, replacement);
  }
  return map;
}

function isLocalDatabaseUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host.endsWith(".local");
  } catch {
    return false;
  }
}

async function syncDatabaseAssets(
  inspectedAssets: readonly InspectedSiteAsset[],
  publicUrlFor: (asset: InspectedSiteAsset) => string,
): Promise<void> {
  const db = getDb();
  const replacements = buildReplacementMap(inspectedAssets, publicUrlFor);

  await db.transaction(async (tx) => {
    const envEmail = process.env.OWNER_BOOTSTRAP_EMAIL?.trim().toLowerCase();
    if (process.env.NODE_ENV === "production" && !envEmail) {
      throw new Error(
        "OWNER_BOOTSTRAP_EMAIL é obrigatório ao executar migração de mídia em produção.",
      );
    }
    const ownerEmail = envEmail || "owner@servosdoespiritosanto.local";

    const [owner] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, ownerEmail))
      .limit(1);

    const ownerId = owner?.id ?? SEED_OWNER_ID;

    for (const asset of inspectedAssets) {
      const publicUrl = publicUrlFor(asset);
      if (asset.fixedMediaId) {
        await tx
          .update(mediaAssets)
          .set({
            storageKey: asset.storageKey,
            publicUrl,
            folder: asset.folder,
            kind: asset.kind,
            mimeType: asset.mimeType,
            sizeBytes: asset.sizeBytes,
            width: asset.width,
            height: asset.height,
            altDefault: asset.altDefault,
            status: "ready",
            deletedAt: null,
          })
          .where(eq(mediaAssets.id, asset.fixedMediaId));
        continue;
      }

      const [existing] = await tx
        .select({ id: mediaAssets.id })
        .from(mediaAssets)
        .where(eq(mediaAssets.storageKey, asset.storageKey))
        .limit(1);

      if (existing) {
        await tx
          .update(mediaAssets)
          .set({
            publicUrl,
            folder: asset.folder,
            kind: asset.kind,
            mimeType: asset.mimeType,
            sizeBytes: asset.sizeBytes,
            width: asset.width,
            height: asset.height,
            altDefault: asset.altDefault,
            status: "ready",
            deletedAt: null,
          })
          .where(eq(mediaAssets.id, existing.id));
      } else {
        await tx.insert(mediaAssets).values({
          storageKey: asset.storageKey,
          publicUrl,
          folder: asset.folder,
          kind: asset.kind,
          mimeType: asset.mimeType,
          sizeBytes: asset.sizeBytes,
          width: asset.width,
          height: asset.height,
          altDefault: asset.altDefault,
          status: "ready",
          uploadedBy: ownerId,
        });
      }
    }

    const blocks = await tx.select().from(contentBlocks);
    for (const block of blocks) {
      const nextDraft = rewriteBlockMediaUrls(
        block.draftData,
        replacements,
      ) as Record<string, unknown>;
      const nextPublished = rewriteBlockMediaUrls(
        block.publishedData,
        replacements,
      ) as Record<string, unknown>;

      await tx
        .update(contentBlocks)
        .set({
          draftData: nextDraft,
          publishedData: nextPublished,
        })
        .where(eq(contentBlocks.id, block.id));
    }

    await tx.insert(auditLogs).values({
      actorId: ownerId,
      action: "media.migration.sync",
      entityType: "media",
      entityId: ownerId,
      requestId: `migrate-${crypto.randomUUID()}`,
      metadata: {
        assetsCount: inspectedAssets.length,
        blocksRewritten: blocks.length,
        mode: isLocalSync ? "local-sync" : "cloud",
      },
    });
  });
}

async function main(): Promise<void> {
  const repoRoot = resolveRepoRoot();
  const inspectedAssets = SITE_ASSET_MANIFEST.map((entry) =>
    inspectSiteAsset(repoRoot, entry),
  );

  const images = inspectedAssets.filter((a) => a.kind === "image").length;
  const videos = inspectedAssets.filter((a) => a.kind === "video").length;
  console.log(
    JSON.stringify({
      event: "media.manifest.inspected",
      total: inspectedAssets.length,
      images,
      videos,
    }),
  );

  if (isDryRun) {
    console.log("MEDIA_DRY_RUN=OK");
    return;
  }

  if (isLocalSync) {
    if (
      process.env.NODE_ENV === "production" ||
      !isLocalDatabaseUrl(process.env.DATABASE_URL)
    ) {
      throw new Error(
        "--local-sync é permitido apenas fora de produção e com DATABASE_URL apontando para localhost, 127.0.0.1 ou *.local.",
      );
    }

    const cmsPublicRoot = path.join(repoRoot, "cms/public/local-media");
    const sitePublicRoot = path.join(repoRoot, "site/public/local-media");

    for (const asset of inspectedAssets) {
      for (const baseRoot of [cmsPublicRoot, sitePublicRoot]) {
        const dest = path.join(baseRoot, asset.storageKey);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(asset.absolutePath, dest);
      }
    }

    await syncDatabaseAssets(
      inspectedAssets,
      (asset) => `/local-media/${asset.storageKey}`,
    );

    console.log(
      JSON.stringify({
        event: "media.local_sync.complete",
        total: inspectedAssets.length,
      }),
    );
    console.log("MEDIA_LOCAL_SYNC=OK");
    return;
  }

  // Modo nuvem: prioriza Cloudinary Free (sem cartão), fallback para Cloudflare R2.
  const cloudinaryEnv = getOptionalCloudinaryEnv();
  if (cloudinaryEnv) {
    const cloudName = cloudinaryEnv.CLOUDINARY_CLOUD_NAME;
    const prefix = cloudinaryEnv.CLOUDINARY_FOLDER_PREFIX;
    const urlByStorageKey = new Map<string, string>();

    for (const asset of inspectedAssets) {
      const publicId = buildCloudinaryPublicId(prefix, asset.storageKey);
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signedParams = {
        overwrite: "true",
        public_id: publicId,
        timestamp,
      };
      const signature = signCloudinaryParams(
        signedParams,
        cloudinaryEnv.CLOUDINARY_API_SECRET,
      );

      const fileBytes = fs.readFileSync(asset.absolutePath);
      const form = new FormData();
      form.append("api_key", cloudinaryEnv.CLOUDINARY_API_KEY);
      form.append("timestamp", timestamp);
      form.append("signature", signature);
      form.append("public_id", publicId);
      form.append("overwrite", "true");
      form.append(
        "file",
        new Blob([fileBytes], { type: asset.mimeType }),
        path.basename(asset.storageKey),
      );

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${asset.kind}/upload`,
        {
          method: "POST",
          body: form,
          signal: AbortSignal.timeout(60_000),
        },
      );

      if (!uploadRes.ok) {
        throw new Error(
          `Falha ao enviar ${asset.storageKey} para o Cloudinary (HTTP ${uploadRes.status}).`,
        );
      }

      const payload = (await uploadRes.json()) as { secure_url?: string };
      const deliveryUrl =
        payload.secure_url ||
        buildCloudinaryDeliveryUrl(cloudName, asset.kind, prefix, asset.storageKey);
      urlByStorageKey.set(asset.storageKey, deliveryUrl);
    }

    await syncDatabaseAssets(
      inspectedAssets,
      (asset) =>
        urlByStorageKey.get(asset.storageKey) ??
        buildCloudinaryDeliveryUrl(cloudName, asset.kind, prefix, asset.storageKey),
    );

    let verified = 0;
    for (const asset of inspectedAssets) {
      const url = urlByStorageKey.get(asset.storageKey);
      if (!url) continue;
      const res = await fetch(url, { method: "HEAD" });
      if (!res.ok) {
        throw new Error(
          `Falha ao verificar URL pública no Cloudinary (${res.status}): ${url}`,
        );
      }
      verified += 1;
    }

    console.log(
      JSON.stringify({
        event: "media.cloudinary_migrate.complete",
        uploaded: inspectedAssets.length,
        verified,
      }),
    );
    console.log("MEDIA_CLOUDINARY_MIGRATE=OK");
    return;
  }

  const r2Env = getOptionalR2Env();
  if (!r2Env) {
    throw new Error(
      "Nenhum provedor de nuvem configurado. Preencha CLOUDINARY_* (recomendado, sem cartão) ou R2_* em cms/.env.",
    );
  }

  const publicBase = r2Env.R2_PUBLIC_BASE_URL.replace(/\/+$/, "");
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${r2Env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: r2Env.R2_ACCESS_KEY_ID,
      secretAccessKey: r2Env.R2_SECRET_ACCESS_KEY,
    },
  });

  for (const asset of inspectedAssets) {
    const body = fs.readFileSync(asset.absolutePath);
    await client.send(
      new PutObjectCommand({
        Bucket: r2Env.R2_BUCKET_NAME,
        Key: asset.storageKey,
        Body: body,
        ContentType: asset.mimeType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
  }

  await syncDatabaseAssets(
    inspectedAssets,
    (asset) => `${publicBase}/${asset.storageKey}`,
  );

  let verified = 0;
  for (const asset of inspectedAssets) {
    const url = `${publicBase}/${asset.storageKey}`;
    const res = await fetch(url, { method: "HEAD" });
    if (!res.ok) {
      throw new Error(`Falha ao verificar URL pública (${res.status}): ${url}`);
    }
    verified += 1;
  }

  console.log(
    JSON.stringify({
      event: "media.r2_migrate.complete",
      uploaded: inspectedAssets.length,
      verified,
    }),
  );
  console.log("MEDIA_R2_MIGRATE=OK");
}

main()
  .catch((error: unknown) => {
    console.error(
      error instanceof Error ? error.message : "Erro na migração de mídia.",
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
