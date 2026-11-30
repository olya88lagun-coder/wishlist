CREATE TYPE "public"."santa_assignment_mode" AS ENUM('automatic', 'external');--> statement-breakpoint
ALTER TABLE "santa_games" ADD COLUMN "assignment_mode" "santa_assignment_mode" DEFAULT 'automatic' NOT NULL;
