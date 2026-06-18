import type { Request, Response } from "express";
import { sendData } from "../../lib/http.js";
import { usersService } from "./users.service.js";

export const usersController = {
  async updateMe(req: Request, res: Response) {
    const user = await usersService.updateProfile(req.user!.id, req.body);
    sendData(res, { user });
  },

  async listContacts(req: Request, res: Response) {
    const contacts = await usersService.listTrustedContacts(req.user!.id);
    sendData(res, { contacts });
  },

  async addContact(req: Request, res: Response) {
    const contact = await usersService.addTrustedContact(req.user!.id, req.body);
    sendData(res, { contact }, 201);
  },

  async deleteContact(req: Request, res: Response) {
    await usersService.deleteTrustedContact(req.user!.id, req.params.id!);
    sendData(res, { ok: true });
  },
};
