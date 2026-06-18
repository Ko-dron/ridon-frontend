import type { VerifyStatus } from "@ridon/shared";
import { notFound } from "../../lib/errors.js";
import { adminRepository } from "./admin.repository.js";

export const adminService = {
  liveRides: () => adminRepository.liveRides(),
  listDrivers: (page: number, limit: number) => adminRepository.listDrivers({ page, limit }),
  listUsers: (page: number, limit: number) => adminRepository.listUsers({ page, limit }),
  metrics: () => adminRepository.metrics(),

  async verifyDriver(driverId: string, decision: VerifyStatus) {
    const profile = await adminRepository.verifyDriver(driverId, decision);
    if (!profile) throw notFound("Driver not found");
    return profile;
  },
};
