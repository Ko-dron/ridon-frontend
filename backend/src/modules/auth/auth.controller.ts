import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { authService } from "./auth.service.js";

export const authController = {
  async register(req: Request, res: Response) {
    const result = await authService.register(req.body);
    sendData(res, result, 201);
  },

  async login(req: Request, res: Response) {
    const result = await authService.login(req.body);
    sendData(res, result);
  },

  async refresh(req: Request, res: Response) {
    const result = await authService.refresh(req.body.refreshToken);
    sendData(res, result);
  },

  async logout(req: Request, res: Response) {
    await authService.logout(req.body.refreshToken);
    sendData(res, { ok: true });
  },

  async requestOtp(req: Request, res: Response) {
    await authService.requestOtp(req.body.phone);
    sendData(res, { ok: true });
  },

  async verifyOtp(req: Request, res: Response) {
    await authService.verifyOtp(req.body);
    sendData(res, { ok: true });
  },

  async me(req: Request, res: Response) {
    const user = await authService.me(req.user!.id);
    sendData(res, { user });
  },
};
