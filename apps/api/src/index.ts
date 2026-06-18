import { createServer } from "node:http";
import { env } from "./env.js";
import { logger } from "./config/logger.js";
import { createApp } from "./app.js";
import { initSocket } from "./realtime/socket.js";

const app = createApp();
const server = createServer(app);
initSocket(server);

server.listen(env.PORT, () => {
  logger.info(`🚀 Ridon API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

const shutdown = (signal: string) => {
  logger.info(`${signal} received, shutting down...`);
  server.close(() => process.exit(0));
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
