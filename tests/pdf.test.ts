import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { certificatePdf, textWidth } from "../lib/pdf.ts";
import { pageParams, totalPages } from "../lib/paginate.ts";

const sample = { name: "Amélie (Test) O'Brien", course: "French A1: Les bases", level: "A1", language: "French", code: "abcd1234", issued: "13/12/2026" };
test("certificate PDF is structurally valid", () => {
  const b = certificatePdf(sample); const s = Buffer.from(b).toString("latin1");
  assert.ok(s.startsWith("%PDF-1.4")); assert.ok(s.trimEnd().endsWith("%%EOF"));
  const start = Number(/startxref\n(\d+)/.exec(s)![1]); assert.equal(s.slice(start, start + 4), "xref");
  const offs = [...s.matchAll(/(\d{10}) 00000 n /g)].map((m) => Number(m[1]));
  assert.equal(offs.length, 6);
  offs.forEach((o, i) => assert.ok(s.slice(o).startsWith(`${i + 1} 0 obj`), `xref offset ${i + 1}`));
  const len = Number(/\/Length (\d+)/.exec(s)![1]); const body = /\nstream\n([\s\S]*?)endstream/.exec(s)![1];
  assert.equal(body.length, len);
  writeFileSync(process.env.PDF_OUT ?? join(tmpdir(), "salvera-test-cert.pdf"), b);
});
test("PDF escapes parentheses and handles accents / non-latin safely", () => {
  const s = Buffer.from(certificatePdf({ ...sample, name: "Zoë (A) 山田" })).toString("latin1");
  assert.ok(s.includes("\\(A\\)")); assert.ok(s.includes("\\353")); assert.ok(!s.includes("山"));
});
test("textWidth grows with text", () => assert.ok(textWidth("WWWW", 12) > textWidth("iiii", 12)));
test("pageParams sanitises and clamps", () => {
  assert.deepEqual(pageParams({ page: "3", q: " a%b,c(d) " }), { page: 3, size: 20, q: "abcd", from: 40, to: 59 });
  assert.equal(pageParams({ page: "-5" }).page, 1); assert.equal(pageParams({ page: "x" }).page, 1);
  assert.equal(totalPages(0), 1); assert.equal(totalPages(41), 3);
});
