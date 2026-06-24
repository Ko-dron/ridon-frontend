"use client";

import { io, type Socket } from "socket.io-client";
import { getAccessToken } from "./auth";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "http://localhost:4000";

let socket: Socket | null = null;

/** Lazily create the authenticated Socket.IO connection (spec §12). */
export function getSocket(): Socket {
  if (!socket) {
    socket = io(WS_URL, {
      auth: { token: getAccessToken() },
      transports: ["websocket"],
      autoConnect: true,
    });
  }
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
