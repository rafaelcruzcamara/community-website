import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    role: text("role").notNull().default("editor"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      "chk_users_name_len",
      sql`char_length(${table.name}) BETWEEN 2 AND 120`,
    ),
    check("chk_users_role", sql`${table.role} IN ('owner', 'editor')`),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("idx_sessions_user_id").on(table.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("idx_accounts_user_id").on(table.userId),
    unique("uq_accounts_provider_account").on(table.providerId, table.accountId),
  ],
);

export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("idx_verifications_identifier").on(table.identifier)],
);

export const invitations = pgTable(
  "invitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    role: text("role").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    invitedBy: uuid("invited_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("chk_invitations_role", sql`${table.role} IN ('owner', 'editor')`),
    check(
      "chk_invitations_expiry",
      sql`${table.expiresAt} > ${table.createdAt}`,
    ),
    check(
      "chk_invitations_mutex",
      sql`NOT (${table.acceptedAt} IS NOT NULL AND ${table.revokedAt} IS NOT NULL)`,
    ),
    index("idx_invitations_email_active")
      .on(table.email)
      .where(sql`${table.acceptedAt} IS NULL AND ${table.revokedAt} IS NULL`),
  ],
);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storageKey: text("storage_key").notNull().unique(),
    publicUrl: text("public_url").notNull(),
    folder: text("folder").notNull(),
    kind: text("kind").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    width: integer("width"),
    height: integer("height"),
    durationMs: integer("duration_ms"),
    altDefault: text("alt_default").notNull().default(""),
    status: text("status").notNull().default("pending"),
    uploadedBy: uuid("uploaded_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "chk_media_folder",
      sql`${table.folder} IN ('home', 'sobre', 'fundacao', 'caminho', 'hallel', 'chacara', 'socio', 'contato', 'ads', 'eventos', 'brand')`,
    ),
    check("chk_media_kind", sql`${table.kind} IN ('image', 'video')`),
    check(
      "chk_media_mime_type",
      sql`${table.mimeType} IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4')`,
    ),
    check("chk_media_size_bytes", sql`${table.sizeBytes} > 0`),
    check(
      "chk_media_width",
      sql`${table.width} IS NULL OR ${table.width} > 0`,
    ),
    check(
      "chk_media_height",
      sql`${table.height} IS NULL OR ${table.height} > 0`,
    ),
    check(
      "chk_media_duration_ms",
      sql`${table.durationMs} IS NULL OR ${table.durationMs} > 0`,
    ),
    check(
      "chk_media_alt_len",
      sql`char_length(${table.altDefault}) <= 220`,
    ),
    check(
      "chk_media_status",
      sql`${table.status} IN ('pending', 'ready', 'failed')`,
    ),
    index("idx_media_folder_created")
      .on(table.status, table.folder, table.createdAt.desc())
      .where(sql`${table.deletedAt} IS NULL`),
    index("idx_media_assets_ready_listing")
      .on(table.status, table.createdAt.desc())
      .where(sql`${table.deletedAt} IS NULL`),
  ],
);

export const contentBlocks = pgTable(
  "content_blocks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pageKey: text("page_key").notNull(),
    blockKey: text("block_key").notNull(),
    schemaVersion: integer("schema_version").notNull().default(1),
    draftData: jsonb("draft_data").$type<Record<string, unknown>>().notNull(),
    publishedData: jsonb("published_data")
      .$type<Record<string, unknown>>()
      .notNull(),
    hasUnpublishedChanges: boolean("has_unpublished_changes")
      .notNull()
      .default(false),
    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (table) => [
    unique("uq_content_blocks_page_block").on(table.pageKey, table.blockKey),
    check(
      "chk_content_blocks_page_key",
      sql`${table.pageKey} IN ('site', 'home', 'sobre', 'fundacao', 'caminho', 'hallel', 'cessao', 'socio', 'contato', 'eventos')`,
    ),
    check(
      "chk_content_blocks_schema_version",
      sql`${table.schemaVersion} >= 1`,
    ),
    index("idx_content_blocks_pending")
      .on(table.hasUnpublishedChanges, table.updatedAt.desc())
      .where(sql`${table.hasUnpublishedChanges} = true`),
  ],
);

export const publishJobs = pgTable(
  "publish_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    triggerSource: text("trigger_source").notNull(),
    status: text("status").notNull(),
    externalDeployId: text("external_deploy_id"),
    errorSummary: text("error_summary"),
    changesCount: integer("changes_count").notNull().default(0),
    triggeredBy: uuid("triggered_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "chk_publish_jobs_trigger_source",
      sql`${table.triggerSource} IN ('manual', 'cron', 'rollback')`,
    ),
    check(
      "chk_publish_jobs_status",
      sql`${table.status} IN ('queued', 'triggered', 'failed')`,
    ),
    check("chk_publish_jobs_changes_count", sql`${table.changesCount} >= 0`),
    check(
      "chk_publish_jobs_completed",
      sql`${table.completedAt} IS NULL OR ${table.completedAt} >= ${table.createdAt}`,
    ),
    index("idx_publish_jobs_created").on(table.createdAt.desc()),
  ],
);

export const contentRevisions = pgTable(
  "content_revisions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    blockId: uuid("block_id")
      .notNull()
      .references(() => contentBlocks.id, { onDelete: "restrict" }),
    publishJobId: uuid("publish_job_id").references(() => publishJobs.id, {
      onDelete: "set null",
    }),
    schemaVersion: integer("schema_version").notNull(),
    snapshotData: jsonb("snapshot_data")
      .$type<Record<string, unknown>>()
      .notNull(),
    publishedBy: uuid("published_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("chk_revisions_schema_version", sql`${table.schemaVersion} >= 1`),
    index("idx_revisions_block_created").on(
      table.blockId,
      table.createdAt.desc(),
    ),
  ],
);

export const adSlots = pgTable(
  "ad_slots",
  {
    id: text("id").primaryKey(),
    pageKey: text("page_key").notNull(),
    label: text("label").notNull(),
    format: text("format").notNull(),
    draftIsVisible: boolean("draft_is_visible").notNull().default(true),
    publishedIsVisible: boolean("published_is_visible").notNull().default(true),
    draftMediaId: uuid("draft_media_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "restrict" }),
    publishedMediaId: uuid("published_media_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "restrict" }),
    draftAlt: text("draft_alt").notNull(),
    publishedAlt: text("published_alt").notNull(),
    draftAriaLabel: text("draft_aria_label").notNull(),
    publishedAriaLabel: text("published_aria_label").notNull(),
    draftHref: text("draft_href").notNull(),
    publishedHref: text("published_href").notNull(),
    draftExternal: boolean("draft_external").notNull().default(false),
    publishedExternal: boolean("published_external").notNull().default(false),
    draftObjectPosition: text("draft_object_position")
      .notNull()
      .default("center center"),
    publishedObjectPosition: text("published_object_position")
      .notNull()
      .default("center center"),
    draftStartsAt: timestamp("draft_starts_at", { withTimezone: true }),
    publishedStartsAt: timestamp("published_starts_at", { withTimezone: true }),
    draftEndsAt: timestamp("draft_ends_at", { withTimezone: true }),
    publishedEndsAt: timestamp("published_ends_at", { withTimezone: true }),
    hasUnpublishedChanges: boolean("has_unpublished_changes")
      .notNull()
      .default(false),
    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      "chk_ad_slots_page_key",
      sql`${table.pageKey} IN ('home', 'sobre', 'eventos', 'global')`,
    ),
    check(
      "chk_ad_slots_format",
      sql`${table.format} IN ('leaderboard', 'wide', 'portrait', 'rect', 'square')`,
    ),
    check(
      "chk_ad_slots_draft_alt_len",
      sql`char_length(${table.draftAlt}) BETWEEN 1 AND 220`,
    ),
    check(
      "chk_ad_slots_published_alt_len",
      sql`char_length(${table.publishedAlt}) BETWEEN 1 AND 220`,
    ),
    check(
      "chk_ad_slots_draft_aria_len",
      sql`char_length(${table.draftAriaLabel}) BETWEEN 1 AND 220`,
    ),
    check(
      "chk_ad_slots_published_aria_len",
      sql`char_length(${table.publishedAriaLabel}) BETWEEN 1 AND 220`,
    ),
    check(
      "chk_ad_slots_draft_href_len",
      sql`char_length(${table.draftHref}) BETWEEN 1 AND 500`,
    ),
    check(
      "chk_ad_slots_published_href_len",
      sql`char_length(${table.publishedHref}) BETWEEN 1 AND 500`,
    ),
    check(
      "chk_ad_slots_draft_dates",
      sql`${table.draftEndsAt} IS NULL OR ${table.draftStartsAt} IS NULL OR ${table.draftEndsAt} >= ${table.draftStartsAt}`,
    ),
    check(
      "chk_ad_slots_published_dates",
      sql`${table.publishedEndsAt} IS NULL OR ${table.publishedStartsAt} IS NULL OR ${table.publishedEndsAt} >= ${table.publishedStartsAt}`,
    ),
  ],
);

export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    description: text("description").notNull().default(""),
    schedule: text("schedule").notNull().default(""),
    importantInfo: text("important_info").notNull().default(""),
    categoryLabel: text("category_label"),
    coverMediaId: uuid("cover_media_id").references(() => mediaAssets.id, {
      onDelete: "restrict",
    }),
    coverObjectPosition: text("cover_object_position")
      .notNull()
      .default("center center"),
    venueName: text("venue_name").notNull().default(""),
    address: text("address").notNull().default(""),
    city: text("city").notNull().default(""),
    state: text("state").notNull().default(""),
    mapsUrl: text("maps_url"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    displayStartsAt: timestamp("display_starts_at", { withTimezone: true }),
    displayEndsAt: timestamp("display_ends_at", { withTimezone: true }),
    registrationUrl: text("registration_url"),
    registrationStartsAt: timestamp("registration_starts_at", {
      withTimezone: true,
    }),
    registrationEndsAt: timestamp("registration_ends_at", {
      withTimezone: true,
    }),
    status: text("status").notNull().default("draft"),
    isFeatured: boolean("is_featured").notNull().default(false),
    isFixed: boolean("is_fixed").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("uq_events_slug_active")
      .on(table.slug)
      .where(sql`${table.deletedAt} IS NULL`),
    check(
      "chk_events_title_len",
      sql`char_length(${table.title}) BETWEEN 3 AND 160`,
    ),
    check("chk_events_summary_len", sql`char_length(${table.summary}) <= 400`),
    check(
      "chk_events_description_len",
      sql`char_length(${table.description}) <= 5000`,
    ),
    check(
      "chk_events_schedule_len",
      sql`char_length(${table.schedule}) <= 4000`,
    ),
    check(
      "chk_events_important_info_len",
      sql`char_length(${table.importantInfo}) <= 2000`,
    ),
    check(
      "chk_events_category_len",
      sql`${table.categoryLabel} IS NULL OR char_length(${table.categoryLabel}) <= 60`,
    ),
    check(
      "chk_events_venue_len",
      sql`char_length(${table.venueName}) <= 160`,
    ),
    check("chk_events_address_len", sql`char_length(${table.address}) <= 300`),
    check("chk_events_city_len", sql`char_length(${table.city}) <= 100`),
    check("chk_events_state_len", sql`char_length(${table.state}) <= 10`),
    check(
      "chk_events_status",
      sql`${table.status} IN ('draft', 'published', 'archived')`,
    ),
    check(
      "chk_events_dates",
      sql`${table.endsAt} IS NULL OR ${table.startsAt} IS NULL OR ${table.endsAt} >= ${table.startsAt}`,
    ),
    check(
      "chk_events_display_dates",
      sql`${table.displayEndsAt} IS NULL OR ${table.displayStartsAt} IS NULL OR ${table.displayEndsAt} >= ${table.displayStartsAt}`,
    ),
    check(
      "chk_events_registration_dates",
      sql`${table.registrationEndsAt} IS NULL OR ${table.registrationStartsAt} IS NULL OR ${table.registrationEndsAt} >= ${table.registrationStartsAt}`,
    ),
    check(
      "chk_events_sort_order",
      sql`${table.sortOrder} BETWEEN -10000 AND 10000`,
    ),
    index("idx_events_public_listing")
      .on(table.status, table.startsAt.asc(), table.sortOrder.asc())
      .where(sql`${table.deletedAt} IS NULL`),
    index("idx_events_admin_listing")
      .on(table.updatedAt.desc(), table.id.desc())
      .where(sql`${table.deletedAt} IS NULL`),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    requestId: text("request_id").notNull(),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_audit_logs_created").on(table.createdAt.desc()),
    uniqueIndex("uq_audit_logs_event_create_idem")
      .on(table.actorId, sql`(${table.metadata}->>'idempotencyKey')`)
      .where(
        sql`${table.action} = 'event.create' AND ${table.metadata} ? 'idempotencyKey'`,
      ),
  ],
);

export const schema = {
  users,
  sessions,
  accounts,
  verifications,
  invitations,
  mediaAssets,
  contentBlocks,
  publishJobs,
  contentRevisions,
  adSlots,
  events,
  auditLogs,
};
