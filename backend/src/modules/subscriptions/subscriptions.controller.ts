import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { subscriptionsService } from "./subscriptions.service.js";

export const subscriptionsController = {
  async plans(_req: Request, res: Response) {
    sendData(res, { plans: subscriptionsService.listPlans() });
  },

  async mine(req: Request, res: Response) {
    sendData(res, await subscriptionsService.getMine(req.user!.id));
  },

  async subscribe(req: Request, res: Response) {
    const subscription = await subscriptionsService.subscribe(req.user!.id, req.body);
    sendData(res, { subscription }, 201);
  },

  async cancel(req: Request, res: Response) {
    const subscription = await subscriptionsService.cancel(req.params.id!, req.user!.id);
    sendData(res, { subscription });
  },
};
