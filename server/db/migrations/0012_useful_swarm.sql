ALTER TABLE "community" ADD COLUMN "fan_post_approval" text DEFAULT 'auto' NOT NULL;--> statement-breakpoint
ALTER TABLE "drop" ADD COLUMN "review_reason" text;--> statement-breakpoint
ALTER TABLE "drop" ADD COLUMN "reviewed_by" text;--> statement-breakpoint
ALTER TABLE "drop" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "drop" ADD CONSTRAINT "drop_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;