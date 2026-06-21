import type { WalletTopupInput } from "@ridon/shared";
import { apiFetch } from "./api";
import { getAccessToken } from "./auth";

export interface WalletBalance {
  balance: number;
  currency: string;
}

export interface WalletTxn {
  id: string;
  amount: string;
  type: "credit" | "debit";
  reference: string | null;
  balanceAfter: string;
  createdAt: string;
}

export interface TopupResult {
  reference: string;
  authorizationUrl: string;
  provider: "paystack" | "mock";
}

function authed<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, { ...options, token: getAccessToken() ?? undefined });
}

export const walletApi = {
  get: () => authed<WalletBalance>("/wallet"),
  transactions: () => authed<{ transactions: WalletTxn[] }>("/wallet/transactions"),
  topup: (input: WalletTopupInput) =>
    authed<TopupResult>("/wallet/topup", { method: "POST", body: JSON.stringify(input) }),
};
