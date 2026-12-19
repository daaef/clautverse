CREATE TABLE "drop_bookmark" (
	"user_id" text NOT NULL,
	"drop_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "drop_bookmark_user_id_drop_id_pk" PRIMARY KEY("user_id","drop_id")
);
--> statement-breakpoint
ALTER TABLE "drop_bookmark" ADD CONSTRAINT "drop_bookmark_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drop_bookmark" ADD CONSTRAINT "drop_bookmark_drop_id_drop_id_fk" FOREIGN KEY ("drop_id") REFERENCES "public"."drop"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "drop_bookmark_user_idx" ON "drop_bookmark" USING btree ("user_id","created_at");