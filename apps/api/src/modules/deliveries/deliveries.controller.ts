import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { deliveriesService } from "./deliveries.service.js";

export const deliveriesController = {
  async create(req: Request, res: Response) {
    const result = await deliveriesService.create(req.user!.id, req.body);
    sendData(res, result, 201);
  },

  async get(req: Request, res: Response) {
    const delivery = await deliveriesService.get(req.params.id!, req.user!.id);
    sendData(res, { delivery });
  },

  async list(req: Request, res: Response) {
    const { page, limit } = req.query as unknown as { page: number; limit: number };
    const deliveries = await deliveriesService.list(req.user!.id, page, limit);
    sendData(res, { deliveries });
  },

  async accept(req: Request, res: Response) {
    const delivery = await deliveriesService.accept(req.params.id!, req.user!.id);
    sendData(res, { delivery });
  },

  async advance(req: Request, res: Response) {
    const delivery = await deliveriesService.advance(req.params.id!, req.user!.id, req.body);
    sendData(res, { delivery });
  },

  async confirm(req: Request, res: Response) {
    const delivery = await deliveriesService.confirm(req.params.id!, req.user!.id, req.body);
    sendData(res, { delivery });
  },

  async cancel(req: Request, res: Response) {
    const delivery = await deliveriesService.cancel(req.params.id!, req.user!.id);
    sendData(res, { delivery });
  },
};
