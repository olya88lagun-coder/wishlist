CREATE TABLE "traffic_daily" (
	"day" date NOT NULL,
	"event" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "traffic_daily_day_event_uq" ON "traffic_daily" USING btree ("day","event");