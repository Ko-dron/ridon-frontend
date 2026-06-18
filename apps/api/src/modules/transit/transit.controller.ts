import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { transitService } from "./transit.service.js";

export const transitController = {
  async routes(_req: Request, res: Response) {
    sendData(res, { routes: await transitService.listRoutes() });
  },

  async route(req: Request, res: Response) {
    sendData(res, { route: await transitService.getRoute(req.params.id!) });
  },

  async journey(req: Request, res: Response) {
    const options = await transitService.planJourney(req.query as never);
    sendData(res, { options });
  },
};
