import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { walletService } from "./wallet.service.js";

export const walletController = {
  async get(req: Request, res: Response) {
    sendData(res, await walletService.getBalance(req.user!.id));
  },

  async topup(req: Request, res: Response) {
    sendData(res, await walletService.topup(req.user!.id, req.body), 201);
  },

  async transactions(req: Request, res: Response) {
    const { page, limit } = req.query as unknown as { page: number; limit: number };
    const transactions = await walletService.listTransactions(req.user!.id, page, limit);
    sendData(res, { transactions });
  },
};
