import { requireUser } from "@/lib/auth";
import { certificatePdf } from "@/lib/pdf";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { supabase } = await requireUser(`/certificate/${params.id}`);
  const { data: c } = await supabase.from("certificates")
    .select("code,issued_at,enrolments(courses(title,level,language),profiles(full_name))").eq("id", params.id).single(); // RLS: owner or admin only
  if (!c) return new Response("Not found", { status: 404 });
  const e: any = c.enrolments;
  const pdf = certificatePdf({ name: e?.profiles?.full_name ?? "Learner", course: e?.courses?.title ?? "", level: e?.courses?.level ?? "", language: e?.courses?.language ?? "",
    code: c.code, issued: new Date(c.issued_at).toLocaleDateString("en-GB") });
  return new Response(pdf.buffer as ArrayBuffer, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="salvera-certificate-${c.code}.pdf"`, "Cache-Control": "private, no-store" } });
}
