CREATE TABLE "bus_routes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(20) NOT NULL,
	"name" varchar(140) NOT NULL,
	"fare" numeric(10, 2) NOT NULL,
	"color" varchar(20),
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bus_stops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"route_id" uuid NOT NULL,
	"name" varchar(140) NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"sequence" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bus_stops" ADD CONSTRAINT "bus_stops_route_id_bus_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."bus_routes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bus_route_code_idx" ON "bus_routes" USING btree ("code");--> statement-breakpoint
CREATE INDEX "bus_stop_route_idx" ON "bus_stops" USING btree ("route_id");