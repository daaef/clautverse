ALTER TABLE "mission" ADD COLUMN "kind" text DEFAULT 'self' NOT NULL;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "target_drop_id" uuid;--> statement-breakpoint
ALTER TABLE "mission" ADD CONSTRAINT "mission_target_drop_id_drop_id_fk" FOREIGN KEY ("target_drop_id") REFERENCES "public"."drop"("id") ON DELETE set null ON UPDATE no action;