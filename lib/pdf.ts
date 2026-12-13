// Minimal dependency-free PDF writer for the certificate (A4 landscape, standard Helvetica fonts).
const W = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,
667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,
556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
export function textWidth(s: string, size: number, bold = false): number {
  let w = 0; for (const ch of s) { const c = ch.codePointAt(0)!; w += c >= 32 && c <= 126 ? W[c - 32] : 556; }
  return (w / 1000) * size * (bold ? 1.06 : 1);
}
function enc(s: string): string { // WinAnsi/latin1 safe, PDF-escaped
  let o = ""; for (const ch of s) { const c = ch.codePointAt(0)!; const b = c > 255 ? 63 : c;
    if (b === 40 || b === 41 || b === 92) o += "\\" + String.fromCharCode(b);
    else if (b < 32 || b > 126) o += "\\" + b.toString(8).padStart(3, "0"); else o += String.fromCharCode(b); }
  return o;
}
export interface CertData { name: string; course: string; level: string; language: string; code: string; issued: string; }
export function certificatePdf(d: CertData): Uint8Array {
  const PW = 842, PH = 595, NAVY = "0.106 0.165 0.361", GREEN = "0.118 0.42 0.208";
  let c = "";
  const center = (t: string, y: number, size: number, bold: boolean, color: string) => {
    const x = Math.max(30, (PW - textWidth(t, size, bold)) / 2);
    c += `BT /${bold ? "F2" : "F1"} ${size} Tf ${color} rg ${x.toFixed(1)} ${y} Td (${enc(t)}) Tj ET\n`; };
  c += `${NAVY} RG 4 w 30 30 ${PW - 60} ${PH - 60} re S\n${GREEN} RG 1 w 40 40 ${PW - 80} ${PH - 80} re S\n`;
  center("SALVERA LANGUAGE ACADEMY", 480, 16, true, GREEN);
  center("Certificate of Completion", 430, 34, true, NAVY);
  center("This certifies that", 375, 14, false, "0.28 0.33 0.41");
  center(d.name, 325, 30, true, NAVY);
  center("has successfully completed", 280, 14, false, "0.28 0.33 0.41");
  center(d.course, 235, 22, true, NAVY);
  center(`${d.language}, CEFR level ${d.level}`, 205, 14, false, "0.28 0.33 0.41");
  center(`Issued ${d.issued}`, 130, 12, false, "0.28 0.33 0.41");
  center(`Certificate code: ${d.code}`, 108, 11, false, "0.28 0.33 0.41");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>`,
    `<< /Length ${c.length} >>\nstream\n${c}endstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  let out = "%PDF-1.4\n"; const off: number[] = [];
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return bytes;
}
