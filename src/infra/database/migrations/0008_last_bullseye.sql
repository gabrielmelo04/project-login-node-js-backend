CREATE TYPE "public"."email_verification_mode" AS ENUM('VE', 'VP');--> statement-breakpoint
ALTER TABLE "email_verifications" ADD COLUMN "mode" "email_verification_mode" NOT NULL;--> statement-breakpoint
CREATE INDEX "email_verifications_mode_idx" ON "email_verifications" USING btree ("mode");