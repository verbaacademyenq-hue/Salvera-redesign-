// Safe lesson rendering. Pure (no framework imports). Allow-list sanitiser: anything not listed is dropped or escaped.
const ALLOWED = new Set(["p","br","hr","h2","h3","h4","h5","h6","strong","b","em","i","u","s","sub","sup","mark","small","span","div","ul","ol","li","dl","dt","dd",
  "blockquote","pre","code","kbd","table","thead","tbody","tfoot","tr","th","td","caption","a","img","audio","source","figure","figcaption"]);
const VOID = new Set(["br", "hr", "img", "source"]);
const ENTITY = /&(?:[a-zA-Z][a-zA-Z0-9]{1,31}|#\d{1,7}|#x[0-9a-fA-F]{1,6});/y;

function escapeText(s: string): string {
  let o = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "&") { ENTITY.lastIndex = i; o += ENTITY.test(s) ? "&" : "&amp;"; } else if (c === "<") o += "&lt;"; else if (c === ">") o += "&gt;"; else o += c;
  }
  return o;
}
const escapeAttr = (s: string) => escapeText(s).replace(/"/g, "&quot;");
const squash = (v: string) => v.replace(/[\u0000-\u0020\u007f-\u009f]+/g, "");
const safeLink = (v: string) => /^(https?:|mailto:|tel:|#|\/(?!\/))/i.test(squash(v));
const safeMedia = (v: string) => /^(https:|\/(?!\/))/i.test(squash(v));
const safeImg = (v: string) => safeMedia(v) || /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(squash(v));
const num = (v: string, max = 4000) => (/^\d{1,4}$/.test(v.trim()) && Number(v) <= max ? v.trim() : null);

function openTag(name: string, raw: string): string {
  const attrs: Record<string, string> = {};
  for (const m of raw.matchAll(/([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  const out: string[] = [];
  const set = (k: string, v: string | null) => { if (v !== null) out.push(`${k}="${escapeAttr(v)}"`); };
  if (attrs.lang && /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(attrs.lang)) set("lang", attrs.lang);
  if (name === "a" && attrs.href !== undefined && safeLink(attrs.href)) { set("href", attrs.href.trim()); if (/^https?:/i.test(squash(attrs.href))) out.push('target="_blank" rel="noopener noreferrer"'); }
  if (name === "img") { if (attrs.src !== undefined && safeImg(attrs.src)) set("src", attrs.src.trim()); set("alt", attrs.alt ?? ""); if (attrs.width) set("width", num(attrs.width)); if (attrs.height) set("height", num(attrs.height)); out.push('loading="lazy"'); }
  if (name === "audio") { if (attrs.src !== undefined && safeMedia(attrs.src)) set("src", attrs.src.trim()); out.push('controls preload="none"'); }
  if (name === "source") { if (attrs.src !== undefined && safeMedia(attrs.src)) set("src", attrs.src.trim()); if (attrs.type && /^audio\/[\w.+-]+$/.test(attrs.type)) set("type", attrs.type); }
  if ((name === "td" || name === "th") ) { if (attrs.colspan) set("colspan", num(attrs.colspan, 100)); if (attrs.rowspan) set("rowspan", num(attrs.rowspan, 100)); }
  if (name === "ol" && attrs.start) set("start", num(attrs.start, 100000));
  return `<${name}${out.length ? " " + out.join(" ") : ""}>`;
}

export function sanitizeHtml(input: string): string {
  const src = input.replace(/<!--[\s\S]*?-->/g, "").replace(/<head\b[\s\S]*?<\/head\s*>/gi, "")
    .replace(/<(script|style|iframe|object|embed|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi, "").replace(/<[!?][^>]*>/g, "");
  const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  const out: string[] = [], stack: string[] = []; let last = 0, m: RegExpExecArray | null;
  while ((m = TAG.exec(src))) {
    out.push(escapeText(src.slice(last, m.index))); last = TAG.lastIndex;
    let name = m[2].toLowerCase(); if (name === "h1") name = "h2";
    if (!ALLOWED.has(name)) continue;
    if (m[1] === "/") { const i = stack.lastIndexOf(name); if (i === -1) continue; while (stack.length > i) out.push(`</${stack.pop()}>`); continue; }
    out.push(openTag(name, m[3])); if (!VOID.has(name)) stack.push(name);
  }
  out.push(escapeText(src.slice(last)));
  while (stack.length) out.push(`</${stack.pop()}>`);
  return out.join("");
}

export const HTML_HINT = /<\/?(p|div|h[1-6]|ul|ol|li|table|tr|td|th|br|hr|strong|b|em|i|span|a|img|blockquote|pre|code|audio)(\s[^<>]*)?\/?>/i;
export const ESCAPED_HINT = /&lt;\/?(p|div|h[1-6]|ul|ol|li|table|tr|td|th|br|hr|strong|em|span|blockquote|pre)(\s|\/|&gt;)/i;
const decodeOnce = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0*39;|&#x27;/g, "'").replace(/&amp;/g, "&");

// Stored HTML is rendered as formatted content; HTML that was stored escaped (shown as raw tags) is decoded once; plain text is shown as written.
export function renderLessonBody(body: string | null | undefined): { kind: "html" | "text" | "empty"; html: string; text: string } {
  const b = body ?? "";
  if (!b.trim()) return { kind: "empty", html: "", text: "" };
  if (HTML_HINT.test(b)) return { kind: "html", html: sanitizeHtml(b), text: "" };
  if (ESCAPED_HINT.test(b)) return { kind: "html", html: sanitizeHtml(decodeOnce(b)), text: "" };
  return { kind: "text", html: "", text: b };
}
