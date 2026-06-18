import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { driversService } from "./drivers.service.js";

export const driversController = {
  async nearby(req: Request, res: Response) {
    const { lat, lng, radiusKm } = req.query as unknown as {
      lat: number;
      lng: number;
      radiusKm: number;
    };
    sendData(res, { drivers: await driversService.nearby(lat, lng, radiusKm) });
  },

  async me(req: Request, res: Response) {
    const profile = await driversService.getMyProfile(req.user!.id);
    sendData(res, { profile });
  },

  async onboard(req: Request, res: Response) {
    const result = await driversService.onboard(req.user!.id, req.body);
    sendData(res, result, 201);
  },

  async setStatus(req: Request, res: Response) {
    const profile = await driversService.setStatus(req.user!.id, req.body);
    sendData(res, { profile });
  },

  async setLocation(req: Request, res: Response) {
    const profile = await driversService.setLocation(req.user!.id, req.body);
    sendData(res, { profile });
  },

  async earnings(req: Request, res: Response) {
    sendData(res, await driversService.earnings(req.user!.id));
  },

  async heatmap(_req: Request, res: Response) {
    sendData(res, driversService.heatmap());
  },

  async forecast(_req: Request, res: Response) {
    sendData(res, driversService.forecast());
  },
};
