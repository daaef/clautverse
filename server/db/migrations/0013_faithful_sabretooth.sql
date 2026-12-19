CREATE TABLE "season" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"show_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"name" text NOT NULL,
	"year" integer,
	CONSTRAINT "season_show_number_uq" UNIQUE("show_id","number")
);
--> statement-breakpoint
CREATE TABLE "season_talent" (
	"season_id" uuid NOT NULL,
	"talent_id" uuid NOT NULL,
	CONSTRAINT "season_talent_season_id_talent_id_pk" PRIMARY KEY("season_id","talent_id")
);
--> statement-breakpoint
CREATE TABLE "show" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"country_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"network" text,
	"image_url" text,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "show_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "onboarding" ADD COLUMN "country_id" uuid;--> statement-breakpoint
ALTER TABLE "onboarding" ADD COLUMN "show_ids" uuid[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "onboarding" ADD COLUMN "season_ids" uuid[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "season" ADD CONSTRAINT "season_show_id_show_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."show"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "season_talent" ADD CONSTRAINT "season_talent_season_id_season_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."season"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "season_talent" ADD CONSTRAINT "season_talent_talent_id_talent_id_fk" FOREIGN KEY ("talent_id") REFERENCES "public"."talent"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "show" ADD CONSTRAINT "show_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "show" ADD CONSTRAINT "show_country_id_country_id_fk" FOREIGN KEY ("country_id") REFERENCES "public"."country"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "show_category_country_idx" ON "show" USING btree ("category_id","country_id");--> statement-breakpoint
ALTER TABLE "onboarding" ADD CONSTRAINT "onboarding_country_id_country_id_fk" FOREIGN KEY ("country_id") REFERENCES "public"."country"("id") ON DELETE no action ON UPDATE no action;