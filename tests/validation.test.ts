import test from "node:test";
import assert from "node:assert/strict";
import { safeNext, checkEvidence, priceToMinor, splitLines, progressPercent, MAX_UPLOAD_BYTES } from "../lib/validation.ts";

test("safeNext blocks open redirects", () => {
  assert.equal(safeNext("/dashboard"), "/dashboard");
  assert.equal(safeNext("//evil.com"), "/dashboard");
  assert.equal(safeNext("https://evil.com"), "/dashboard");
  assert.equal(safeNext("/\\evil.com"), "/dashboard");
  assert.equal(safeNext(undefined), "/dashboard");
});
test("checkEvidence enforces type and size", () => {
  assert.equal(checkEvidence(1000, "image/png"), null);
  assert.ok(checkEvidence(MAX_UPLOAD_BYTES + 1, "image/png"));
  assert.ok(checkEvidence(1000, "text/html"));
});
test("priceToMinor", () => {
  assert.equal(priceToMinor("150.00"), 15000);
  assert.equal(priceToMinor("12.5"), 1250);
  assert.equal(priceToMinor(""), null);
  assert.equal(priceToMinor("-5"), null);
  assert.equal(priceToMinor("abc"), null);
});
test("splitLines", () => assert.deepEqual(splitLines(" a \n\n b\n"), ["a", "b"]));
test("progressPercent", () => {
  assert.equal(progressPercent(0, 0), 0);
  assert.equal(progressPercent(1, 4), 25);
  assert.equal(progressPercent(9, 4), 100);
});
