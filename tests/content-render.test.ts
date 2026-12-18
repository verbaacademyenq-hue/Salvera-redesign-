import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { sanitizeHtml, renderLessonBody } from "../lib/richtext.ts";
import { MAX_LESSON_CHARS } from "../lib/validation.ts";

const root = new URL("..", import.meta.url).pathname; const read = (f: string) => readFileSync(join(root, f), "utf8");
function walk(d: string, o: string[] = []): string[] { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p, o) : /\.tsx?$/.test(f) && o.push(p); } return o; }

test("formatted HTML is kept: headings, lists, tables, emphasis, exercises", () => {
  const h = sanitizeHtml('<h1>Unit 1</h1><p>Bonjour <strong>tout</strong> le <em>monde</em></p><ul><li>un</li><li>deux</li></ul><table><tr><th colspan="2">A</th></tr><tr><td>a</td><td>b</td></tr></table><p lang="fr">Où est la gare ?</p>');
  for (const part of ["<h2>Unit 1</h2>", "<strong>tout</strong>", "<em>monde</em>", "<li>deux</li>", '<th colspan="2">', "<td>b</td>", '<p lang="fr">Où est la gare ?</p>']) assert.ok(h.includes(part), part);
});
test("accents, ampersands, quotes and French punctuation survive unchanged", () => {
  const h = sanitizeHtml("<p>Café &amp; thé — « Ça va ? » l’élève &eacute;tudie 5 < 6 & 7</p>");
  assert.ok(h.includes("Café &amp; thé — « Ça va ? » l’élève &eacute;tudie 5 &lt; 6 &amp; 7"), h);
});
test("hostile content is neutralised", () => {
  const bad = ['<script>alert(1)</script>x', '<img src=x onerror=alert(1)>', '<a href="javascript:alert(1)">k</a>', '<a href="jav&#x61;script:alert(1)">k</a>', '<p onclick="x()">t</p>',
    '<iframe src="https://evil"></iframe>', '<svg onload=alert(1)></svg>', '<style>body{display:none}</style>', '<a href="data:text/html;base64,AAAA">k</a>', '<p style="position:fixed">t</p>', '<audio src="javascript:x">'];
  for (const b of bad) { const h = sanitizeHtml(b); assert.ok(!/<script|onerror|onclick|onload|javascript:|<iframe|<style|data:text|style=|<svg/i.test(h), `${b} -> ${h}`); }
  assert.ok(sanitizeHtml('<a href="https://ok.example/x">k</a>').includes('rel="noopener noreferrer"'));
});
test("unbalanced tags are repaired and cannot swallow the page", () => {
  const h = sanitizeHtml("<div><p>one<ul><li>a</div>stray</b></p>"); const o = (h.match(/<(div|p|ul|li)>/g) ?? []).length, c = (h.match(/<\/(div|p|ul|li)>/g) ?? []).length; assert.equal(o, c);
});
test("legitimate code examples stay readable, not executed", () => {
  const h = sanitizeHtml("<pre><code>&lt;div class=&quot;x&quot;&gt;Hello&lt;/div&gt;</code></pre>");
  assert.equal(h, "<pre><code>&lt;div class=&quot;x&quot;&gt;Hello&lt;/div&gt;</code></pre>");
});
test("render modes: html, escaped-html (decoded once), plain text, empty", () => {
  assert.equal(renderLessonBody("<p>Hi</p>").kind, "html");
  const esc = renderLessonBody("&lt;h2&gt;Unit&lt;/h2&gt;&lt;p&gt;Text&lt;/p&gt;"); assert.equal(esc.kind, "html"); assert.ok(esc.html.includes("<h2>Unit</h2>") && esc.html.includes("<p>Text</p>"));
  const t = renderLessonBody("Line one\n\nLine two"); assert.equal(t.kind, "text"); assert.equal(t.text, "Line one\n\nLine two");
  assert.equal(renderLessonBody("  \n ").kind, "empty"); assert.equal(renderLessonBody(null).kind, "empty");
});
test("a very long lesson is rendered completely (no truncation)", () => {
  const para = "<p>Phrase d’exemple numéro N avec des détails.</p>"; const big = Array.from({ length: 8000 }, (_, i) => para.replace("N", String(i))).join("");
  const h = renderLessonBody(big).html; assert.equal((h.match(/<p>/g) ?? []).length, 8000); assert.ok(h.includes("numéro 7999"));
});
test("editor never silently truncates lessons", () => {
  const a = read("app/actions/admin.ts"); assert.ok(!/slice\(0,\s*\d+\)/.test(a), "no .slice truncation in admin actions");
  assert.ok(a.includes("MAX_LESSON_CHARS") && a.includes('"too_long"')); assert.ok(MAX_LESSON_CHARS >= 400_000);
});
test("only LessonBody injects HTML; lesson page uses it", () => {
  const hits = walk(join(root, "app")).concat(walk(join(root, "components"))).filter((f) => read(f.replace(root, "")).includes("dangerouslySetInnerHTML")).map((f) => f.replace(root, ""));
  assert.deepEqual(hits, ["components/LessonBody.tsx"]);
  const lp = read("app/learn/[courseId]/[lessonId]/page.tsx"); assert.ok(lp.includes("<LessonBody body={lesson.body}") && !lp.includes("whitespace-pre-wrap"));
});
test("access rules unchanged: unlock check, outline RPC, RLS-only body read, paid redirect", () => {
  const lp = read("app/learn/[courseId]/[lessonId]/page.tsx"); assert.ok(lp.includes("course_outline") && lp.includes("entry.unlocked") && lp.includes('from("lessons")'));
  const op = read("app/learn/[courseId]/page.tsx"); assert.ok(op.includes("canAccessCourse") && op.includes("course_outline") && op.includes("l.unlocked"));
  const sql = read("supabase/schema.sql"); assert.ok(sql.includes("create policy l_read on lessons for select using (lesson_unlocked(id))"));
});
test("numbering: learner and admin lists number by order, not by stored position", () => {
  assert.ok(!read("app/learn/[courseId]/page.tsx").includes("l.position")); assert.ok(!read("app/admin/courses/[id]/page.tsx").includes("l.position"));
});
test("audit-content.sql is read-only", () => {
  const q = read("supabase/audit-content.sql").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
  assert.ok(!/\b(insert|update|delete|drop|alter|truncate|create|grant)\b/i.test(q));
});
