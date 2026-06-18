CREATE EXTENSION IF NOT EXISTS postgis;--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD COLUMN "geog" geography(Point,4326) GENERATED ALWAYS AS (CASE WHEN "current_lng" IS NOT NULL AND "current_lat" IS NOT NULL THEN ST_SetSRID(ST_MakePoint("current_lng","current_lat"),4326)::geography END) STORED;--> statement-breakpoint
CREATE INDEX "driver_profiles_geog_idx" ON "driver_profiles" USING gist ("geog");--> statement-breakpoint
ALTER TABLE "rental_vehicles" ADD COLUMN "geog" geography(Point,4326) GENERATED ALWAYS AS (CASE WHEN "lng" IS NOT NULL AND "lat" IS NOT NULL THEN ST_SetSRID(ST_MakePoint("lng","lat"),4326)::geography END) STORED;--> statement-breakpoint
CREATE INDEX "rental_vehicles_geog_idx" ON "rental_vehicles" USING gist ("geog");
