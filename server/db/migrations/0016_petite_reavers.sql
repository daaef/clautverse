ALTER TABLE "onboarding" ADD COLUMN "category_ids" uuid[] DEFAULT '{}' NOT NULL;
--> statement-breakpoint
-- Existing rows picked one interest: carry it over as the list.
UPDATE "onboarding" SET "category_ids" = ARRAY["category_id"] WHERE "category_id" IS NOT NULL;
