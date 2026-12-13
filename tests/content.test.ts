import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { NAV, FOOTER_LEGAL, ACCOUNT_LINKS, SITE, LEVELS } from "../lib/site.ts";
import { EXAMS, examSlug } from "../lib/exams.ts";
import { ENQUIRY_FIELDS, INTERESTS, LANGUAGES, LEVEL_OPTIONS, composeMessage } from "../lib/enquiry.ts";

const root = new URL("..", import.meta.url).pathname;
const pageFor = (href: string) => join(root, "app", href === "/" ? "" : href, "page.tsx");
function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) { const p = join(dir, f); statSync(p).isDirectory() ? walk(p, out) : /\.tsx?$/.test(f) && out.push(p); }
  return out;
}

test("every navigation, footer and account link has a page", () => {
  for (const [, h] of [...NAV, ...FOOTER_LEGAL, ...ACCOUNT_LINKS, ["Home", "/"] as [string, string]]) assert.ok(existsSync(pageFor(h)), `missing page for ${h}`);
});
test("every static href in app/ and components/ resolves to a page or route", () => {
  const bad: string[] = [];
  for (const f of [...walk(join(root, "app")), ...walk(join(root, "components"))]) {
    for (const m of readFileSync(f, "utf8").matchAll(/href="(\/[a-z0-9/-]*)"/g)) {
      const h = m[1]; if (!existsSync(pageFor(h)) && !existsSync(join(root, "app", h, "route.ts"))) bad.push(`${f.replace(root, "")}: ${h}`);
    }
  }
  assert.deepEqual(bad, []);
});
test("homepage is public (not gated and not a redirect)", () => {
  const home = readFileSync(join(root, "app/page.tsx"), "utf8");
  assert.ok(!/requireUser|redirect\(/.test(home));
  assert.ok(!/PROTECTED\s*=\s*\[[^\]]*"\/"/.test(readFileSync(join(root, "middleware.ts"), "utf8")));
});
test("all required examinations are present, grouped by language", () => {
  const codes = EXAMS.map((e) => e.code);
  for (const c of ["DELF", "DALF", "TCF", "TCF Canada", "TEF / TEF Canada", "IELTS", "TOEFL"]) assert.ok(codes.includes(c), c);
  assert.deepEqual(EXAMS.filter((e) => e.language === "French").map((e) => e.code), ["DELF", "DALF", "TCF", "TCF Canada", "TEF / TEF Canada"]);
  assert.deepEqual(EXAMS.filter((e) => e.language === "English").map((e) => e.code), ["IELTS", "TOEFL"]);
  assert.equal(new Set(EXAMS.map((e) => examSlug(e.code))).size, EXAMS.length);
  for (const e of EXAMS) { assert.ok(INTERESTS.includes(e.label), `${e.code} missing from enquiry options`); assert.ok(e.summary.length > 40); }
});
test("no unverified affiliation is claimed by default", () => assert.deepEqual(SITE.affiliations, []));
test("Netlify static form matches the fields the browser submits", () => {
  const html = readFileSync(join(root, "public/__forms.html"), "utf8");
  assert.match(html, /name="enquiry"/); assert.match(html, /data-netlify="true"/); assert.match(html, /netlify-honeypot="bot-field"/);
  for (const f of [...ENQUIRY_FIELDS, "bot-field"]) assert.ok(html.includes(`name="${f}"`), `static form lacks ${f}`);
  const ui = readFileSync(join(root, "components/EnquiryForm.tsx"), "utf8");
  for (const f of ENQUIRY_FIELDS) assert.ok(ui.includes(`name="${f}"`), `UI lacks ${f}`);
  assert.ok(ui.includes('"/__forms.html"') && ui.includes('"form-name": "enquiry"') && ui.includes("submitEnquiry"));
  assert.ok(readFileSync(join(root, "middleware.ts"), "utf8").includes("__forms.html"), "middleware must skip the form path");
});
test("enquiry options are sane and message composition keeps every field", () => {
  assert.ok(LANGUAGES.length && LEVEL_OPTIONS.length && LEVELS.length === 5);
  const m = composeMessage({ language: "French", level: "A2", interest: "DELF", message: "  I want B1 by June.  " });
  for (const part of ["French", "A2", "DELF", "I want B1 by June."]) assert.ok(m.includes(part));
  assert.ok(m.length < 3000);
  assert.equal(composeMessage({ message: "Just a question here" }), "Learning goals:\nJust a question here");
});
test("no secret or service-role key reaches client components", () => {
  for (const f of walk(join(root, "components")).concat(walk(join(root, "app")))) {
    const s = readFileSync(f, "utf8");
    if (/^\s*["']use client["']/.test(s)) assert.ok(!/SERVICE_ROLE|RESEND_API_KEY|supabase\/admin/.test(s), `${f} is a client file touching secrets`);
  }
});
