import Flash from "@/components/Flash";
import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import CourseForm from "@/components/CourseForm";
import { addLesson, saveLesson, deleteLesson, moveLesson, uploadMaterial, deleteMaterial } from "@/app/actions/admin";
export const dynamic = "force-dynamic";
export default async function EditCourse({ params, searchParams }: { params: { id: string }; searchParams: { saved?: string; error?: string; ok?: string; err?: string } }) {
  const { supabase } = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const { data: c } = await supabase.from("courses").select("*").eq("id", params.id).single();
  if (!c) notFound();
  const [{ data: lessons }, { data: mats }] = await Promise.all([
    supabase.from("lessons").select("id,position,title,body").eq("course_id", c.id).order("position"),
    supabase.from("materials").select("id,title,lesson_id,downloadable").eq("course_id", c.id)]);
  return (<main className="mx-auto max-w-3xl px-5 py-12"><Link href="/admin/courses" className="underline">Courses</Link>
    <h1 className="text-3xl mt-3">{c.title}</h1>
    <Flash sp={searchParams} />
    <p className="mt-2"><Link href={`/learn/${c.id}`} className="underline">Preview lessons as a learner</Link></p>
    <CourseForm c={c} />
    <h2 className="text-2xl mt-12">Lessons</h2>
    {!lessons?.length && <p className="mt-3">No lessons yet.</p>}
    <div className="mt-4 space-y-3">{lessons?.map((l, i) => (
      <details key={l.id} className="border border-slate-200 rounded-md p-4"><summary className="cursor-pointer font-medium">{i + 1}. {l.title} <span className="text-sm font-normal text-slate-500">({(l.body ?? "").length.toLocaleString("en-GB")} characters)</span></summary>
        <p className="mt-2 text-sm"><Link href={`/learn/${c.id}/${l.id}`} className="underline">Preview as a learner</Link></p>
        <form action={saveLesson} className="mt-3 space-y-3"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="courseId" value={c.id} />
          <input name="title" defaultValue={l.title} required className="field" /><textarea name="body" rows={8} defaultValue={l.body ?? ""} className="field" />
          <SubmitButton className="btn btn-primary">Save lesson</SubmitButton></form>
        <div className="mt-3 flex flex-wrap gap-2">{[["-1", "Move up"], ["1", "Move down"]].map(([d, t]) => (<form key={d} action={moveLesson}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="courseId" value={c.id} /><input type="hidden" name="dir" value={d} /><SubmitButton className="btn btn-outline">{t}</SubmitButton></form>))}</div>
        <form action={deleteLesson} className="mt-2"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="courseId" value={c.id} />
          <SubmitButton confirm="Delete this lesson and its learner progress?" className="btn btn-outline">Delete lesson</SubmitButton></form></details>))}</div>
    <form action={addLesson} className="mt-6 space-y-3 border-t border-slate-200 pt-6"><h3 className="text-xl">Add lesson (added at the end)</h3>
      <input type="hidden" name="courseId" value={c.id} /><input name="title" required placeholder="Lesson title" className="field" />
      <textarea name="body" rows={6} placeholder="Lesson text" className="field" /><SubmitButton className="btn btn-green">Add lesson</SubmitButton></form>
    <h2 className="text-2xl mt-12">Materials</h2>
    <ul className="mt-3 space-y-2">{mats?.map((m) => (<li key={m.id} className="flex flex-wrap justify-between gap-3 items-center"><span>{m.title}{m.downloadable ? " (downloadable)" : " (hidden from learners)"}
      {m.lesson_id ? ` , lesson ${(lessons?.findIndex((l) => l.id === m.lesson_id) ?? -1) + 1 || "?"}` : ""}</span>
      <form action={deleteMaterial}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="courseId" value={c.id} /><SubmitButton confirm="Delete this material?" className="btn btn-outline">Delete</SubmitButton></form></li>))}</ul>
    <form action={uploadMaterial} className="mt-4 space-y-3"><input type="hidden" name="courseId" value={c.id} />
      <input name="title" required placeholder="Material title" className="field" />
      <select name="lessonId" className="field"><option value="">Whole course (not shown in a lesson)</option>{lessons?.map((l, i) => <option key={l.id} value={l.id}>Lesson {i + 1}: {l.title}</option>)}</select>
      <input name="file" type="file" required className="field" />
      <label className="flex items-center gap-2"><input type="checkbox" name="downloadable" className="h-5 w-5" /> Learners may download this file</label>
      <SubmitButton className="btn btn-green">Upload material</SubmitButton></form></main>);
}
