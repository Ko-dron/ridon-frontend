import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { rentalsService } from "./rentals.service.js";

export const rentalsController = {
  async nearby(req: Request, res: Response) {
    const vehicles = await rentalsService.nearby(req.query as never);
    sendData(res, { vehicles });
  },

  async unlock(req: Request, res: Response) {
    const result = await rentalsService.unlock(req.user!.id, req.body);
    sendData(res, result, 201);
  },

  async end(req: Request, res: Response) {
    const result = await rentalsService.end(req.params.id!, req.user!.id, req.body);
    sendData(res, result);
  },

  async get(req: Request, res: Response) {
    const rental = await rentalsService.get(req.params.id!, req.user!.id);
    sendData(res, { rental });
  },

  async list(req: Request, res: Response) {
    const { page, limit } = req.query as unknown as { page: number; limit: number };
    const rentals = await rentalsService.list(req.user!.id, page, limit);
    sendData(res, { rentals });
  },
};
