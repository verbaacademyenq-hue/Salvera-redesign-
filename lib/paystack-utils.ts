import { createHmac, timingSafeEqual } from "node:crypto";

export const MAX_RATE_AGE_SECONDS = 48 * 60 * 60;

export function isFreshPositiveRate(rate: unknown, updatedAtUnix: unknown, nowUnix = Math.floor(Date.now() / 1000)): boolean {
  const value = Number(rate);
  const updated = Number(updatedAtUnix);
  return Number.isFinite(value) && value > 0 && Number.isFinite(updated) &&
    updated <= nowUnix + 300 && nowUnix - updated <= MAX_RATE_AGE_SECONDS;
}

export function toPesewas(usd: number, rate: number): number {
  const amount = Math.round(usd * rate * 100);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("Converted payment amount is invalid.");
  return amount;
}

export function paystackTransactionMatches(tx: any, reference: string, expectedPesewas: number): boolean {
  const transactionId = Number(tx?.id);
  return tx?.status === "success" && tx?.reference === reference && tx?.currency === "GHS" &&
    Number.isSafeInteger(transactionId) && transactionId > 0 &&
    Number.isSafeInteger(expectedPesewas) && expectedPesewas > 0 && Number(tx?.amount) === expectedPesewas;
}

export function verifyPaystackSignature(rawBody: string, signature: string | null, key: string): boolean {
  if (!signature || !key || !/^[a-f0-9]{128}$/i.test(signature)) return false;
  const expected = createHmac("sha512", key).update(rawBody).digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
