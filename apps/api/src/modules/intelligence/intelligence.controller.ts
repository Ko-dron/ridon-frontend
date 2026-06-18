import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { demandPredictor, fraudDetector, routeOptimizer } from "../../services/ai.service.js";

export const intelligenceController = {
  async demand(req: Request, res: Response) {
    const { lat, lng } = req.query as unknown as { lat: number; lng: number };
    sendData(res, { demand: demandPredictor.predict({ lat, lng }) });
  },

  async optimizeRoute(req: Request, res: Response) {
    sendData(res, { route: routeOptimizer.optimize(req.body.stops) });
  },

  async fraudScore(req: Request, res: Response) {
    sendData(res, { assessment: fraudDetector.score(req.body) });
  },
};
