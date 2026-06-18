import type { WalletTopupInput } from "@ridon/shared";
import { paymentsService } from "../payments/payments.service.js";
import { walletRepository } from "./wallet.repository.js";

export const walletService = {
  async getBalance(userId: string) {
    const wallet = await walletRepository.getOrCreate(userId);
    return { balance: Number(wallet.balance), currency: wallet.currency };
  },

  /** Start a top-up: returns a checkout URL; the wallet is credited on webhook. */
  topup(userId: string, input: WalletTopupInput) {
    return paymentsService.initialize(userId, { amount: input.amount, method: input.method });
  },

  listTransactions(userId: string, page: number, limit: number) {
    return walletRepository.listTxns(userId, { page, limit });
  },
};
