import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { adminService } from "./admin.service.js";

export const adminController = {
  async liveRides(_req: Request, res: Response) {
    sendData(res, { rides: await adminService.liveRides() });
  },

  async listDrivers(req: Request, res: Response) {
    const { page, limit } = req.query as unknown as { page: number; limit: number };
    sendData(res, { drivers: await adminService.listDrivers(page, limit) });
  },

  async verifyDriver(req: Request, res: Response) {
    const profile = await adminService.verifyDriver(req.params.id!, req.body.decision);
    sendData(res, { profile });
  },

  async listUsers(req: Request, res: Response) {
    const { page, limit } = req.query as unknown as { page: number; limit: number };
    sendData(res, { users: await adminService.listUsers(page, limit) });
  },

  async metrics(_req: Request, res: Response) {
    sendData(res, await adminService.metrics());
  },

  async complaints(_req: Request, res: Response) {
    // Placeholder: complaints/disputes inbox lands in a later phase.
    sendData(res, { complaints: [] });
  },
};
