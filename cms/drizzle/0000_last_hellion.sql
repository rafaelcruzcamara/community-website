CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ad_slots" (
	"id" text PRIMARY KEY NOT NULL,
	"page_key" text NOT NULL,
	"label" text NOT NULL,
	"format" text NOT NULL,
	"draft_is_visible" boolean DEFAULT true NOT NULL,
	"published_is_visible" boolean DEFAULT true NOT NULL,
	"draft_media_id" uuid NOT NULL,
	"published_media_id" uuid NOT NULL,
	"draft_alt" text NOT NULL,
	"published_alt" text NOT NULL,
	"draft_aria_label" text NOT NULL,
	"published_aria_label" text NOT NULL,
	"draft_href" text NOT NULL,
	"published_href" text NOT NULL,
	"draft_external" boolean DEFAULT false NOT NULL,
	"published_external" boolean DEFAULT false NOT NULL,
	"draft_object_position" text DEFAULT 'center center' NOT NULL,
	"published_object_position" text DEFAULT 'center center' NOT NULL,
	"draft_starts_at" timestamp with time zone,
	"published_starts_at" timestamp with time zone,
	"draft_ends_at" timestamp with time zone,
	"published_ends_at" timestamp with time zone,
	"has_unpublished_changes" boolean DEFAULT false NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_ad_slots_page_key" CHECK ("ad_slots"."page_key" IN ('home', 'sobre', 'eventos', 'global')),
	CONSTRAINT "chk_ad_slots_format" CHECK ("ad_slots"."format" IN ('leaderboard', 'wide', 'portrait', 'rect', 'square')),
	CONSTRAINT "chk_ad_slots_draft_alt_len" CHECK (char_length("ad_slots"."draft_alt") BETWEEN 1 AND 220),
	CONSTRAINT "chk_ad_slots_published_alt_len" CHECK (char_length("ad_slots"."published_alt") BETWEEN 1 AND 220),
	CONSTRAINT "chk_ad_slots_draft_aria_len" CHECK (char_length("ad_slots"."draft_aria_label") BETWEEN 1 AND 220),
	CONSTRAINT "chk_ad_slots_published_aria_len" CHECK (char_length("ad_slots"."published_aria_label") BETWEEN 1 AND 220),
	CONSTRAINT "chk_ad_slots_draft_href_len" CHECK (char_length("ad_slots"."draft_href") BETWEEN 1 AND 500),
	CONSTRAINT "chk_ad_slots_published_href_len" CHECK (char_length("ad_slots"."published_href") BETWEEN 1 AND 500),
	CONSTRAINT "chk_ad_slots_draft_dates" CHECK ("ad_slots"."draft_ends_at" IS NULL OR "ad_slots"."draft_starts_at" IS NULL OR "ad_slots"."draft_ends_at" >= "ad_slots"."draft_starts_at"),
	CONSTRAINT "chk_ad_slots_published_dates" CHECK ("ad_slots"."published_ends_at" IS NULL OR "ad_slots"."published_starts_at" IS NULL OR "ad_slots"."published_ends_at" >= "ad_slots"."published_starts_at")
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"request_id" text NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_blocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page_key" text NOT NULL,
	"block_key" text NOT NULL,
	"schema_version" integer DEFAULT 1 NOT NULL,
	"draft_data" jsonb NOT NULL,
	"published_data" jsonb NOT NULL,
	"has_unpublished_changes" boolean DEFAULT false NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "uq_content_blocks_page_block" UNIQUE("page_key","block_key"),
	CONSTRAINT "chk_content_blocks_page_key" CHECK ("content_blocks"."page_key" IN ('site', 'home', 'sobre', 'fundacao', 'caminho', 'hallel', 'cessao', 'socio', 'contato', 'eventos')),
	CONSTRAINT "chk_content_blocks_schema_version" CHECK ("content_blocks"."schema_version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "content_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"block_id" uuid NOT NULL,
	"publish_job_id" uuid,
	"schema_version" integer NOT NULL,
	"snapshot_data" jsonb NOT NULL,
	"published_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_revisions_schema_version" CHECK ("content_revisions"."schema_version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"schedule" text DEFAULT '' NOT NULL,
	"important_info" text DEFAULT '' NOT NULL,
	"category_label" text,
	"cover_media_id" uuid,
	"cover_object_position" text DEFAULT 'center center' NOT NULL,
	"venue_name" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"state" text DEFAULT '' NOT NULL,
	"maps_url" text,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"display_starts_at" timestamp with time zone,
	"display_ends_at" timestamp with time zone,
	"registration_url" text,
	"registration_starts_at" timestamp with time zone,
	"registration_ends_at" timestamp with time zone,
	"status" text DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"is_fixed" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "chk_events_title_len" CHECK (char_length("events"."title") BETWEEN 3 AND 160),
	CONSTRAINT "chk_events_summary_len" CHECK (char_length("events"."summary") <= 400),
	CONSTRAINT "chk_events_description_len" CHECK (char_length("events"."description") <= 5000),
	CONSTRAINT "chk_events_schedule_len" CHECK (char_length("events"."schedule") <= 4000),
	CONSTRAINT "chk_events_important_info_len" CHECK (char_length("events"."important_info") <= 2000),
	CONSTRAINT "chk_events_category_len" CHECK ("events"."category_label" IS NULL OR char_length("events"."category_label") <= 60),
	CONSTRAINT "chk_events_venue_len" CHECK (char_length("events"."venue_name") <= 160),
	CONSTRAINT "chk_events_address_len" CHECK (char_length("events"."address") <= 300),
	CONSTRAINT "chk_events_city_len" CHECK (char_length("events"."city") <= 100),
	CONSTRAINT "chk_events_state_len" CHECK (char_length("events"."state") <= 10),
	CONSTRAINT "chk_events_status" CHECK ("events"."status" IN ('draft', 'published', 'archived')),
	CONSTRAINT "chk_events_dates" CHECK ("events"."ends_at" IS NULL OR "events"."starts_at" IS NULL OR "events"."ends_at" >= "events"."starts_at"),
	CONSTRAINT "chk_events_display_dates" CHECK ("events"."display_ends_at" IS NULL OR "events"."display_starts_at" IS NULL OR "events"."display_ends_at" >= "events"."display_starts_at"),
	CONSTRAINT "chk_events_registration_dates" CHECK ("events"."registration_ends_at" IS NULL OR "events"."registration_starts_at" IS NULL OR "events"."registration_ends_at" >= "events"."registration_starts_at")
);
--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"role" text NOT NULL,
	"token_hash" text NOT NULL,
	"invited_by" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitations_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "chk_invitations_role" CHECK ("invitations"."role" IN ('owner', 'editor'))
);
--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"storage_key" text NOT NULL,
	"public_url" text NOT NULL,
	"folder" text NOT NULL,
	"kind" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"width" integer,
	"height" integer,
	"duration_ms" integer,
	"alt_default" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"uploaded_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "media_assets_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "chk_media_folder" CHECK ("media_assets"."folder" IN ('home', 'sobre', 'fundacao', 'caminho', 'hallel', 'chacara', 'socio', 'contato', 'ads', 'eventos', 'brand')),
	CONSTRAINT "chk_media_kind" CHECK ("media_assets"."kind" IN ('image', 'video')),
	CONSTRAINT "chk_media_mime_type" CHECK ("media_assets"."mime_type" IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4')),
	CONSTRAINT "chk_media_size_bytes" CHECK ("media_assets"."size_bytes" > 0),
	CONSTRAINT "chk_media_width" CHECK ("media_assets"."width" IS NULL OR "media_assets"."width" > 0),
	CONSTRAINT "chk_media_height" CHECK ("media_assets"."height" IS NULL OR "media_assets"."height" > 0),
	CONSTRAINT "chk_media_duration_ms" CHECK ("media_assets"."duration_ms" IS NULL OR "media_assets"."duration_ms" > 0),
	CONSTRAINT "chk_media_alt_len" CHECK (char_length("media_assets"."alt_default") <= 220),
	CONSTRAINT "chk_media_status" CHECK ("media_assets"."status" IN ('pending', 'ready', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "publish_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"idempotency_key" text NOT NULL,
	"trigger_source" text NOT NULL,
	"status" text NOT NULL,
	"external_deploy_id" text,
	"error_summary" text,
	"changes_count" integer DEFAULT 0 NOT NULL,
	"triggered_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "publish_jobs_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "chk_publish_jobs_trigger_source" CHECK ("publish_jobs"."trigger_source" IN ('manual', 'cron', 'rollback')),
	CONSTRAINT "chk_publish_jobs_status" CHECK ("publish_jobs"."status" IN ('queued', 'triggered', 'failed')),
	CONSTRAINT "chk_publish_jobs_changes_count" CHECK ("publish_jobs"."changes_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" text DEFAULT 'editor' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "chk_users_name_len" CHECK (char_length("users"."name") BETWEEN 2 AND 120),
	CONSTRAINT "chk_users_role" CHECK ("users"."role" IN ('owner', 'editor'))
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_slots" ADD CONSTRAINT "ad_slots_draft_media_id_media_assets_id_fk" FOREIGN KEY ("draft_media_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_slots" ADD CONSTRAINT "ad_slots_published_media_id_media_assets_id_fk" FOREIGN KEY ("published_media_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_slots" ADD CONSTRAINT "ad_slots_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_blocks" ADD CONSTRAINT "content_blocks_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_block_id_content_blocks_id_fk" FOREIGN KEY ("block_id") REFERENCES "public"."content_blocks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_publish_job_id_publish_jobs_id_fk" FOREIGN KEY ("publish_job_id") REFERENCES "public"."publish_jobs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_published_by_users_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_cover_media_id_media_assets_id_fk" FOREIGN KEY ("cover_media_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publish_jobs" ADD CONSTRAINT "publish_jobs_triggered_by_users_id_fk" FOREIGN KEY ("triggered_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_accounts_user_id" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_audit_logs_created" ON "audit_logs" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_content_blocks_pending" ON "content_blocks" USING btree ("has_unpublished_changes","updated_at" DESC NULLS LAST) WHERE "content_blocks"."has_unpublished_changes" = true;--> statement-breakpoint
CREATE INDEX "idx_revisions_block_created" ON "content_revisions" USING btree ("block_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "uq_events_slug_active" ON "events" USING btree ("slug") WHERE "events"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_events_public_listing" ON "events" USING btree ("status","starts_at","sort_order") WHERE "events"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_invitations_email_active" ON "invitations" USING btree ("email") WHERE "invitations"."accepted_at" IS NULL AND "invitations"."revoked_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_media_folder_created" ON "media_assets" USING btree ("status","folder","created_at" DESC NULLS LAST) WHERE "media_assets"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_publish_jobs_created" ON "publish_jobs" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_sessions_user_id" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_verifications_identifier" ON "verifications" USING btree ("identifier");