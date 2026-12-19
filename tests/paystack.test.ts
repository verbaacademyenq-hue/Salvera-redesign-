import test from "node:test";
import assert from "node:assert/strict";
import { isFreshPositiveRate, paystackTransactionMatches, toPesewas, verifyPaystackSignature } from "../lib/paystack-utils.ts";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

test("USD to GHS conversion rounds to whole pesewas", () => {
  assert.equal(toPesewas(10, 15.123456), 15123);
  assert.equal(toPesewas(10, 15.125), 15125);
});

test("invalid conversion rates are rejected", () => {
  assert.throws(() => toPesewas(10, 0));
  assert.throws(() => toPesewas(10, Number.NaN));
});

test("exchange rate must be positive and no older than 48 hours", () => {
  const now = 2_000_000_000;
  assert.equal(isFreshPositiveRate(15, now - 10, now), true);
  assert.equal(isFreshPositiveRate(15, now - 48 * 60 * 60, now), true);
  assert.equal(isFreshPositiveRate(15, now - 48 * 60 * 60 - 1, now), false);
  assert.equal(isFreshPositiveRate(0, now, now), false);
  assert.equal(isFreshPositiveRate(15, now + 301, now), false);
});

test("only exact successful GHS transaction and amount match", () => {
  const tx = { id: 12345, status: "success", reference: "SALVERA-abc", currency: "GHS", amount: 15123 };
  assert.equal(paystackTransactionMatches(tx, "SALVERA-abc", 15123), true);
  assert.equal(paystackTransactionMatches({ ...tx, status: "failed" }, "SALVERA-abc", 15123), false);
  assert.equal(paystackTransactionMatches({ ...tx, amount: 15122 }, "SALVERA-abc", 15123), false);
  assert.equal(paystackTransactionMatches({ ...tx, currency: "USD" }, "SALVERA-abc", 15123), false);
  assert.equal(paystackTransactionMatches({ ...tx, reference: "other" }, "SALVERA-abc", 15123), false);
  assert.equal(paystackTransactionMatches({ ...tx, id: "not-a-number" }, "SALVERA-abc", 15123), false);
});

test("webhook HMAC signature is verified and tampering is rejected", () => {
  const body = JSON.stringify({ event: "charge.success", data: { reference: "SALVERA-abc" } });
  const key = "test-secret";
  const signature = createHmac("sha512", key).update(body).digest("hex");
  assert.equal(verifyPaystackSignature(body, signature, key), true);
  assert.equal(verifyPaystackSignature(body + " ", signature, key), false);
  assert.equal(verifyPaystackSignature(body, "", key), false);
  assert.equal(verifyPaystackSignature(body, signature, "wrong-secret"), false);
});

test("Paystack migration enforces unique references, transaction IDs and verified approval", () => {
  const sql = readFileSync(new URL("../supabase/per_lesson_paystack.sql", import.meta.url), "utf8");
  assert.match(sql, /payments_paystack_reference_uidx/);
  assert.match(sql, /payments_paystack_transaction_uidx/);
  assert.match(sql, /CREATE POLICY payments_own_lesson_insert/);
  assert.match(sql, /Paystack rows are inserted by the server-side service-role client/);
  assert.match(sql, /Paystack payment must be verified before approval/);
  assert.match(sql, /Verified Paystack transaction details are immutable/);
});

test("manual payment remains available while Paystack approval is guarded", () => {
  const form = readFileSync(new URL("../components/PaymentForm.tsx", import.meta.url), "utf8");
  const admin = readFileSync(new URL("../app/actions/admin.ts", import.meta.url), "utf8");
  assert.match(form, /Already paid by bank or mobile money\? Submit manual payment/);
  assert.match(admin, /paystack_status !== "success"/);
  assert.match(admin, /reviewer: user.id/);
  assert.match(admin, /admin_note: note \|\| null/);
});
