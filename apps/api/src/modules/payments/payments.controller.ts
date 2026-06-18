import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { paymentsService } from "./payments.service.js";

export const paymentsController = {
  async initialize(req: Request, res: Response) {
    sendData(res, await paymentsService.initialize(req.user!.id, req.body), 201);
  },

  /** Provider webhook — verified by signature, never trusts the client (spec §10). */
  async webhook(req: Request, res: Response) {
    const signature = req.header("x-paystack-signature");
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body));
    await paymentsService.handleWebhook(rawBody, signature, req.body);
    res.status(200).json({ received: true });
  },
};
