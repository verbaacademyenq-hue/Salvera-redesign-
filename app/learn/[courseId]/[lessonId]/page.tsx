import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import LessonBody from "@/components/LessonBody";
import { completeLesson } from "@/app/actions/learner";
export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: { params: { courseId: string; lessonId: string } }) {
  const { supabase } = await requireUser(`/learn/${params.courseId}/${params.lessonId}`);
  const { data: outline } = await supabase.rpc("course_outline", { cid: params.courseId });
  const entry = (outline as any[] | null)?.find((l) => l.id === params.lessonId);
  if (!entry) notFound();
  if (!entry.unlocked) return (<main className="mx-auto max-w-3xl px-5 py-12"><h1 className="text-2xl">This lesson is locked</h1>
    <p className="mt-3">Complete the earlier lessons first.</p><Link href={`/learn/${params.courseId}`} className="btn btn-primary mt-4">Back to lessons</Link></main>);
  // Body is protected by RLS; null here means access was denied.
  const { data: lesson } = await supabase.from("lessons").select("id,title,body").eq("id", params.lessonId).single();
  if (!lesson) notFound();
  const { data: mats } = await supabase.from("materials").select("id,title,storage_path").eq("lesson_id", lesson.id).eq("downloadable", true);
  const files = await Promise.all((mats ?? []).map(async (m) => {
    const { data } = await supabase.storage.from("materials").createSignedUrl(m.storage_path, 600);
    return { ...m, url: data?.signedUrl };
  }));
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Link href={`/learn/${params.courseId}`} className="underline">All lessons</Link>
      <h1 className="text-3xl mt-3">{lesson.title}</h1>
      <LessonBody body={lesson.body} />
      {files.length > 0 && (<section className="mt-8"><h2 className="text-xl">Resources</h2>
        <ul className="mt-2 space-y-1">{files.filter((f) => f.url).map((f) => <li key={f.id}><a href={f.url} className="underline" rel="noopener">{f.title}</a></li>)}</ul></section>)}
      <form action={completeLesson} className="mt-10">
        <input type="hidden" name="lessonId" value={lesson.id} /><input type="hidden" name="courseId" value={params.courseId} />
        {entry.completed ? <p className="text-forest font-medium">Lesson completed.</p> : <SubmitButton className="btn btn-green">Mark lesson complete</SubmitButton>}
      </form>
    </main>
  );
}
