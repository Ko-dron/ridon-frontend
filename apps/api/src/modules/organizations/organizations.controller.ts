import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { organizationsService } from "./organizations.service.js";

export const organizationsController = {
  async create(req: Request, res: Response) {
    const organization = await organizationsService.create(req.user!.id, req.body);
    sendData(res, { organization }, 201);
  },

  async list(req: Request, res: Response) {
    sendData(res, { organizations: await organizationsService.list(req.user!.id) });
  },

  async get(req: Request, res: Response) {
    const organization = await organizationsService.get(req.params.id!, req.user!.id);
    sendData(res, { organization });
  },

  async addMember(req: Request, res: Response) {
    const member = await organizationsService.addMember(req.params.id!, req.user!.id, req.body);
    sendData(res, { member }, 201);
  },

  async removeMember(req: Request, res: Response) {
    await organizationsService.removeMember(req.params.id!, req.user!.id, req.params.userId!);
    sendData(res, { ok: true });
  },

  async chargeRide(req: Request, res: Response) {
    const ride = await organizationsService.chargeRide(
      req.params.id!,
      req.user!.id,
      req.params.rideId!,
    );
    sendData(res, { ride });
  },

  async statement(req: Request, res: Response) {
    const statement = await organizationsService.statement(
      req.params.id!,
      req.user!.id,
      req.query as never,
    );
    sendData(res, { statement });
  },
};
