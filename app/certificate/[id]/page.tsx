import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
export const dynamic = "force-dynamic";
export default async function Certificate({ params }: { params: { id: string } }) {
  const { supabase } = await requireUser(`/certificate/${params.id}`);
  const { data: c } = await supabase.from("certificates")
    .select("code,issued_at,enrolments(courses(title,level,language),profiles(full_name))").eq("id", params.id).single();
  if (!c) notFound();
  const e: any = c.enrolments;
  return (<main className="mx-auto max-w-3xl px-5 py-12"><div className="border-4 border-navy p-8 text-center">
    <p className="text-forest font-semibold">SALVERA Language Academy</p>
    <h1 className="text-3xl mt-4">Certificate of Completion</h1>
    <p className="mt-6">This certifies that</p><p className="text-2xl font-bold text-navy mt-2">{e?.profiles?.full_name}</p>
    <p className="mt-4">has completed</p><p className="text-xl font-semibold text-navy mt-2">{e?.courses?.title}</p>
    <p>{e?.courses?.language}, CEFR level {e?.courses?.level}</p>
    <p className="mt-6 text-sm">Issued {new Date(c.issued_at).toLocaleDateString("en-GB")}. Certificate code: {c.code}</p></div>
    <Link href={`/certificate/${params.id}/pdf`} className="btn btn-primary mt-4">Download PDF</Link></main>);
}
