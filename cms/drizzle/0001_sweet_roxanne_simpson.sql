CREATE UNIQUE INDEX "uq_audit_logs_event_create_idem" ON "audit_logs" USING btree ("actor_id",("metadata"->>'idempotencyKey')) WHERE "audit_logs"."action" = 'event.create' AND "audit_logs"."metadata" ? 'idempotencyKey';--> statement-breakpoint
CREATE INDEX "idx_events_admin_listing" ON "events" USING btree ("updated_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "events"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_media_assets_ready_listing" ON "media_assets" USING btree ("status","created_at" DESC NULLS LAST) WHERE "media_assets"."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "uq_accounts_provider_account" UNIQUE("provider_id","account_id");--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "chk_events_sort_order" CHECK ("events"."sort_order" BETWEEN -10000 AND 10000);--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "chk_invitations_expiry" CHECK ("invitations"."expires_at" > "invitations"."created_at");--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "chk_invitations_mutex" CHECK (NOT ("invitations"."accepted_at" IS NOT NULL AND "invitations"."revoked_at" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "publish_jobs" ADD CONSTRAINT "chk_publish_jobs_completed" CHECK ("publish_jobs"."completed_at" IS NULL OR "publish_jobs"."completed_at" >= "publish_jobs"."created_at");