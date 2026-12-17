import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loginErrorMessage, emailSendError, updatePasswordErrorKey, siteUrl, parseOtpType, callbackNext, PASSWORD_MESSAGES } from "../lib/auth-helpers.ts";

const root = new URL("..", import.meta.url).pathname; const read = (f: string) => readFileSync(join(root, f), "utf8");

test("login errors are specific, not one catch-all", () => {
  assert.match(loginErrorMessage({ code: "email_not_confirmed" }), /not been confirmed/);
  assert.match(loginErrorMessage({ message: "Email not confirmed" }), /not been confirmed/);
  assert.equal(loginErrorMessage({ code: "invalid_credentials" }), "Email or password is incorrect.");
  assert.equal(loginErrorMessage({ message: "Invalid login credentials" }), "Email or password is incorrect.");
  assert.match(loginErrorMessage({ status: 429 }), /Too many/);
  assert.doesNotMatch(loginErrorMessage({ message: "fetch failed" }), /incorrect/);
});
test("email rate limits are reported instead of faking success", () => {
  assert.match(emailSendError({ status: 429 }), /limit/); assert.match(emailSendError({ code: "over_email_send_rate_limit" }), /limit/);
  assert.match(emailSendError({ message: "boom" }), /could not send/);
});
test("password update errors map to the right message", () => {
  assert.equal(updatePasswordErrorKey({ code: "same_password" }), "same"); assert.equal(updatePasswordErrorKey({ code: "weak_password" }), "weak");
  assert.equal(updatePasswordErrorKey({ name: "AuthSessionMissingError", message: "Auth session missing!" }), "expired");
  assert.equal(updatePasswordErrorKey({ status: 401 }), "expired"); assert.equal(updatePasswordErrorKey({ message: "x" }), "failed");
  for (const k of ["mismatch", "same", "weak", "expired", "failed"]) assert.ok(PASSWORD_MESSAGES[k]);
});
test("site URL prefers the visitor's real address over a wrong env value", () => {
  assert.equal(siteUrl("https://salvera-redesign.netlify.app", "x.com", "https", "http://localhost:3000"), "https://salvera-redesign.netlify.app");
  assert.equal(siteUrl(null, "salvera-redesign.netlify.app", "https", "http://localhost:3000"), "https://salvera-redesign.netlify.app");
  assert.equal(siteUrl(null, null, null, "https://example.org/"), "https://example.org");
  assert.equal(siteUrl("javascript:alert(1)", null, null, undefined), ""); assert.equal(siteUrl(null, null, null, undefined), "");
});
test("OTP types and callback destination", () => {
  assert.equal(parseOtpType("recovery"), "recovery"); assert.equal(parseOtpType("evil"), null); assert.equal(parseOtpType(null), null);
  assert.equal(callbackNext({ type: "recovery", recoveryHint: false, nextParam: "/dashboard", safeNext: "/dashboard" }), "/reset-password");
  assert.equal(callbackNext({ type: null, recoveryHint: true, nextParam: null, safeNext: "/dashboard" }), "/reset-password");
  assert.equal(callbackNext({ type: null, recoveryHint: true, nextParam: "/dashboard", safeNext: "/dashboard" }), "/dashboard");
  assert.equal(callbackNext({ type: "signup", recoveryHint: false, nextParam: "/dashboard", safeNext: "/dashboard" }), "/dashboard");
});
test("auth wiring: callback, middleware, actions", () => {
  const cb = read("app/auth/callback/route.ts"); assert.ok(cb.includes("verifyOtp") && cb.includes("exchangeCodeForSession"));
  const mw = read("middleware.ts"); assert.ok(mw.includes('"/auth/callback"') && mw.includes("token_hash") && mw.includes("maybeSingle") && mw.includes("not-admin"));
  const act = read("app/login/actions.ts"); assert.ok(act.includes("loginErrorMessage") && act.includes("siteUrl(") && !act.includes("${process.env.NEXT_PUBLIC_SITE_URL}/auth"));
  assert.ok(act.includes('"/admin"'), "admins land on /admin"); assert.ok(act.includes("data.session"));
  assert.ok(!act.includes("Email or password is incorrect"), "catch-all message must live only in the helper");
});
test("admin role comes only from the database; nothing hardcoded", () => {
  const a = read("lib/auth.ts"); assert.ok(a.includes('from("profiles")') && a.includes('"admin"') && !/@/.test(a.replace(/@\/lib/g, "")));
  for (const f of ["app/login/actions.ts", "middleware.ts", "components/Header.tsx"]) assert.ok(!/verbaacademy|gmail\.com/.test(read(f)), `${f} hardcodes an address`);
});
test("SQL helpers: verify.sql is read-only; fix-admin.sql needs an email and keeps data", () => {
  const v = read("supabase/verify.sql").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
  assert.ok(!/\b(insert|update|delete|drop|alter|truncate|create|grant)\b/i.test(v), "verify.sql must not write");
  const f = read("supabase/fix-admin.sql"); assert.ok(f.includes("PUT-ADMIN-EMAIL-HERE") && !/@/.test(f.replace(/--.*$/gm, "")));
  assert.ok(!/\b(drop|truncate|delete\s+from)\b/i.test(f.replace(/--.*$/gm, "")), "fix-admin.sql must not delete data");
});
