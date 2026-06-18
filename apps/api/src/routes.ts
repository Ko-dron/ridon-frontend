import { Router, type Router as RouterType } from "express";
import { authRouter } from "./modules/auth/auth.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";
import { driversRouter } from "./modules/drivers/drivers.routes.js";
import { ridesRouter } from "./modules/rides/rides.routes.js";
import { walletRouter } from "./modules/wallet/wallet.routes.js";
import { paymentsRouter } from "./modules/payments/payments.routes.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { safetyRouter } from "./modules/safety/safety.routes.js";
import { deliveriesRouter } from "./modules/deliveries/deliveries.routes.js";
import { subscriptionsRouter } from "./modules/subscriptions/subscriptions.routes.js";
import { rentalsRouter } from "./modules/rentals/rentals.routes.js";
import { transitRouter } from "./modules/transit/transit.routes.js";
import { intelligenceRouter } from "./modules/intelligence/intelligence.routes.js";
import { organizationsRouter } from "./modules/organizations/organizations.routes.js";

/** Mounts all /api/v1 resource routers. Grows per phase (spec §7). */
export const apiRouter: RouterType = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ data: { status: "ok", ts: new Date().toISOString() } });
});

apiRouter.use("/auth", authRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/drivers", driversRouter);
apiRouter.use("/rides", ridesRouter);
apiRouter.use("/wallet", walletRouter);
apiRouter.use("/payments", paymentsRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/safety", safetyRouter);
apiRouter.use("/deliveries", deliveriesRouter);
apiRouter.use("/subscriptions", subscriptionsRouter);
apiRouter.use("/rentals", rentalsRouter);
apiRouter.use("/transit", transitRouter);
apiRouter.use("/intelligence", intelligenceRouter);
apiRouter.use("/organizations", organizationsRouter);
