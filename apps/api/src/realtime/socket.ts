import type { Server as HttpServer } from "node:http";
import { Server as IOServer, type Socket } from "socket.io";
import { corsOrigins } from "../env.js";
import { logger } from "../config/logger.js";
import { verifyAccessToken } from "../lib/jwt.js";
import type { UserRole } from "@ridon/shared";

interface SocketUser {
  id: string;
  role: UserRole;
}

declare module "socket.io" {
  interface Socket {
    user?: SocketUser;
  }
}

let io: IOServer | undefined;

/**
 * Bootstrap Socket.IO with JWT auth on connect (spec §12).
 * Rooms: ride:{id}, driver:{id}, passenger:{id}, admin.
 */
export function initSocket(server: HttpServer): IOServer {
  io = new IOServer(server, {
    cors: { origin: corsOrigins, credentials: true },
  });

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ??
      socket.handshake.headers.authorization?.replace("Bearer ", "");
    if (!token) return next(new Error("unauthorized"));
    try {
      const payload = verifyAccessToken(token);
      socket.user = { id: payload.sub, role: payload.role };
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const user = socket.user!;
    // Personal + role rooms.
    socket.join(`${user.role}:${user.id}`);
    if (user.role === "admin") socket.join("admin");
    logger.debug({ userId: user.id, role: user.role }, "socket connected");

    socket.on("ride:join", (rideId: string) => socket.join(`ride:${rideId}`));
    socket.on("ride:leave", (rideId: string) => socket.leave(`ride:${rideId}`));

    // Driver location relay → ride room (full handler lands in Phase 1/2).
    socket.on("driver:location_update", (payload: { rideId?: string; lat: number; lng: number }) => {
      if (payload.rideId) {
        socket.to(`ride:${payload.rideId}`).emit("ride:driver_location", {
          driverId: user.id,
          lat: payload.lat,
          lng: payload.lng,
        });
      }
    });

    socket.on("disconnect", () => {
      logger.debug({ userId: user.id }, "socket disconnected");
    });
  });

  return io;
}

/** Access the initialized io instance from services. */
export function getIO(): IOServer {
  if (!io) throw new Error("Socket.IO not initialized");
  return io;
}
