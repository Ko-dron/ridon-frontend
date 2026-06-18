import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { safetyService } from "./safety.service.js";

export const safetyController = {
  async sos(req: Request, res: Response) {
    const result = await safetyService.sos(req.user!.id, req.body);
    sendData(res, result, 201);
  },

  async logEvent(req: Request, res: Response) {
    const event = await safetyService.logEvent(req.user!.id, req.body);
    sendData(res, { event }, 201);
  },

  async list(req: Request, res: Response) {
    const events = await safetyService.list(req.user!.id);
    sendData(res, { events });
  },

  async resolve(req: Request, res: Response) {
    await safetyService.resolve(req.params.id!, req.user!.id);
    sendData(res, { ok: true });
  },
};
