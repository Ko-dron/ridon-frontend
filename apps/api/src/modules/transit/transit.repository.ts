import { asc, eq } from "drizzle-orm";
import { db, busRoutes, busStops } from "@ridon/db";

export type BusRouteRow = typeof busRoutes.$inferSelect;
export type BusStopRow = typeof busStops.$inferSelect;

export const transitRepository = {
  listRoutes() {
    return db.query.busRoutes.findMany({
      where: eq(busRoutes.isActive, true),
      orderBy: asc(busRoutes.code),
    });
  },

  findRoute(id: string) {
    return db.query.busRoutes.findFirst({
      where: eq(busRoutes.id, id),
      with: { stops: { orderBy: asc(busStops.sequence) } },
    });
  },

  /** Every active route with its ordered stops — used by the journey planner. */
  routesWithStops() {
    return db.query.busRoutes.findMany({
      where: eq(busRoutes.isActive, true),
      with: { stops: { orderBy: asc(busStops.sequence) } },
    });
  },
};
