CREATE TABLE "email_verifications" (
	"id" varchar(40) PRIMARY KEY NOT NULL,
	"account_id" varchar(40) NOT NULL,
	"code" char(6) NOT NULL,
	"used" boolean DEFAULT false NOT NULL,
	"expire_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "email_verifications_account_id_idx" ON "email_verifications" USING btree ("account_id");