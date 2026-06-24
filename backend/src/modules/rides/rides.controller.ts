import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { ridesService } from "./rides.service.js";

export const ridesController = {
  async quote(req: Request, res: Response) {
    sendData(res, await ridesService.quote(req.body));
  },

  async create(req: Request, res: Response) {
    const result = await ridesService.create(req.user!.id, req.body);
    sendData(res, result, 201);
  },

  async get(req: Request, res: Response) {
    const ride = await ridesService.get(req.params.id!, req.user!.id);
    sendData(res, { ride });
  },

  async list(req: Request, res: Response) {
    const { page, limit } = req.query as unknown as { page: number; limit: number };
    const rides = await ridesService.list(req.user!.id, page, limit);
    sendData(res, { rides });
  },

  async placeBid(req: Request, res: Response) {
    const bid = await ridesService.placeBid(req.params.id!, req.user!.id, req.body);
    sendData(res, { bid }, 201);
  },

  async listBids(req: Request, res: Response) {
    const bids = await ridesService.listBids(req.params.id!, req.user!.id);
    sendData(res, { bids });
  },

  async acceptBid(req: Request, res: Response) {
    const ride = await ridesService.acceptBid(req.params.id!, req.user!.id, req.body);
    sendData(res, { ride });
  },

  async cancel(req: Request, res: Response) {
    const ride = await ridesService.cancel(req.params.id!, req.user!.id, req.body?.reason);
    sendData(res, { ride });
  },

  async start(req: Request, res: Response) {
    const ride = await ridesService.start(req.params.id!, req.user!.id);
    sendData(res, { ride });
  },

  async complete(req: Request, res: Response) {
    const ride = await ridesService.complete(req.params.id!, req.user!.id);
    sendData(res, { ride });
  },

  async rate(req: Request, res: Response) {
    const rating = await ridesService.rate(req.params.id!, req.user!.id, req.body);
    sendData(res, { rating }, 201);
  },

  async share(req: Request, res: Response) {
    const link = await ridesService.getShareLink(req.params.id!, req.user!.id);
    sendData(res, link);
  },

  /** Public — backs the read-only trip-share page; no auth. */
  async sharedView(req: Request, res: Response) {
    const ride = await ridesService.resolveShare(req.params.token!);
    sendData(res, { ride });
  },
};
