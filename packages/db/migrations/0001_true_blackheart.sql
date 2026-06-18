CREATE TYPE "public"."rental_status" AS ENUM('active', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."rental_vehicle_status" AS ENUM('available', 'in_use', 'maintenance');--> statement-breakpoint
CREATE TYPE "public"."rental_vehicle_type" AS ENUM('bike', 'scooter', 'ebike');--> statement-breakpoint
CREATE TABLE "rental_vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "rental_vehicle_type" NOT NULL,
	"code" varchar(20) NOT NULL,
	"status" "rental_vehicle_status" DEFAULT 'available' NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"battery_level" integer,
	"price_per_minute" numeric(10, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rentals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"status" "rental_status" DEFAULT 'active' NOT NULL,
	"start_lat" double precision,
	"start_lng" double precision,
	"end_lat" double precision,
	"end_lng" double precision,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"minutes" integer,
	"rate_per_minute" numeric(10, 2) NOT NULL,
	"cost" numeric(10, 2)
);
--> statement-breakpoint
ALTER TABLE "rentals" ADD CONSTRAINT "rentals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rentals" ADD CONSTRAINT "rentals_vehicle_id_rental_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."rental_vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "rental_vehicle_code_idx" ON "rental_vehicles" USING btree ("code");--> statement-breakpoint
CREATE INDEX "rental_vehicle_status_idx" ON "rental_vehicles" USING btree ("status");