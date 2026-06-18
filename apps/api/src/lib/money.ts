/** Money helpers. Balances are kept to 2 decimals (pesewas) to avoid float drift. */

export const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Compute the balance after a credit/debit. Throws `insufficient_funds` (matched
 * by callers) when a debit would overdraw. Pure — the wallet repository wraps
 * this in a transaction; unit-testable on its own.
 */
export function nextBalance(current: number, amount: number, type: "credit" | "debit"): number {
  const delta = type === "credit" ? amount : -amount;
  const next = round2(current + delta);
  if (next < 0) throw new Error("insufficient_funds");
  return next;
}
