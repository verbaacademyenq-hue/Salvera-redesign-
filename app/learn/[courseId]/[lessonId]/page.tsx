import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { completeLesson } from "@/app/actions/learner";

export const dynamic = "force-dynamic";

export default async function LessonPage({
  params
}: {
  params: { courseId: string; lessonId: string }
}) {
  const { supabase } = await requireUser(
    `/learn/${params.courseId}/${params.lessonId}`
  );

  const { data: outline } = await supabase.rpc("course_outline", {
    cid: params.courseId
  });

  const entry = (outline as any[] | null)?.find(
    (l) => l.id === params.lessonId
  );

  if (!entry) notFound();

  if (!entry.unlocked) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-2xl">This lesson is locked</h1>
        <p className="mt-3">
          Payment must be approved and earlier required lessons completed.
        </p>
        <Link href={`/learn/${params.courseId}`} className="btn btn-primary mt-4">
          Back to lessons
        </Link>
      </main>
    );
  }

  const { data: lesson } = await supabase.from("lessons")
    .select("id,title,content_text")
    .eq("id", params.lessonId)
    .single();

  if (!lesson) notFound();

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Link href={`/learn/${params.courseId}`} className="underline">
        All lessons
      </Link>
      <h1 className="text-3xl mt-3">{lesson.title}</h1>
      <div className="mt-6 whitespace-pre-wrap leading-relaxed">
        {lesson.content_text}
      </div>

      <form action={completeLesson} className="mt-10">
        <input type="hidden" name="lessonId" value={lesson.id} />
        <input type="hidden" name="courseId" value={params.courseId} />
        {entry.completed
          ? <p className="text-forest font-medium">Lesson completed.</p>
          : <SubmitButton className="btn btn-green">Mark lesson complete</SubmitButton>}
      </form>
    </main>
  );
}
