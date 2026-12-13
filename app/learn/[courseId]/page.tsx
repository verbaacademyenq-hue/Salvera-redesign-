import Link from "next/link";
import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import { requireUser, canAccessCourse } from "@/lib/auth";
export const dynamic = "force-dynamic";

export default async function CourseOutline({ params }: { params: { courseId: string } }) {
  const { supabase, user } = await requireUser(`/learn/${params.courseId}`);
  if (!/^[0-9a-f-]{36}$/i.test(params.courseId)) notFound();
  if (!(await canAccessCourse(supabase, user.id, params.courseId))) redirect(`/catalogue/${params.courseId}`);
  const { data: course } = await supabase.from("courses").select("title,level,language").eq("id", params.courseId).single();
  const { data: outline } = await supabase.rpc("course_outline", { cid: params.courseId });
  if (!course || !outline) notFound(); // not enrolled/authorised returns an empty outline
  const lessons = outline as any[];
  const { data: resources } = await supabase.from("materials").select("id,title,storage_path").eq("course_id", params.courseId).is("lesson_id", null).eq("downloadable", true);
  const files = await Promise.all((resources ?? []).map(async (m) => ({ ...m, url: (await supabase.storage.from("materials").createSignedUrl(m.storage_path, 600)).data?.signedUrl })));
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Link href="/dashboard" className="underline">Dashboard</Link>
      <h1 className="text-3xl mt-3">{course.title}</h1>
      {!lessons.length && <p className="mt-6">No lessons have been added to this course yet.</p>}
      <ol className="mt-6 space-y-2">
        {lessons.map((l) => (
          <li key={l.id} className="border border-slate-200 rounded-md p-4 flex items-center justify-between gap-3">
            <span>{l.position}. {l.title}</span>
            {l.unlocked ? <Link href={`/learn/${params.courseId}/${l.id}`} className="btn btn-outline">{l.completed ? "Review" : "Open"}</Link>
              : <span className="text-sm">Locked</span>}
          </li>))}
      </ol>
      {files.some((f) => f.url) && (<section className="mt-8"><h2 className="text-xl">Course resources</h2><ul className="mt-2 space-y-1">{files.filter((f) => f.url).map((f) => <li key={f.id}><a href={f.url} className="underline" rel="noopener">{f.title}</a></li>)}</ul></section>)}
    </main>
  );
}
