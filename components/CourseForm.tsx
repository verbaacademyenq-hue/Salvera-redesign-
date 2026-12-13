import { saveCourse } from "@/app/actions/admin";
export default function CourseForm({ c }: { c?: any }) {
  return (
    <form action={saveCourse} className="mt-6 space-y-4">
      {c && <input type="hidden" name="id" value={c.id} />}
      <label className="block">Title<input name="title" required defaultValue={c?.title} className="field mt-1" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">Language<select name="language" defaultValue={c?.language ?? "English"} className="field mt-1"><option>English</option><option>French</option></select></label>
        <label className="block">Level<select name="level" defaultValue={c?.level ?? "A1"} className="field mt-1">{["Pre-A1", "A1", "A2", "B1", "B2"].map((l) => <option key={l}>{l}</option>)}</select></label>
        <label className="block">Price (e.g. 150.00)<input name="price" defaultValue={c?.price_minor != null ? (c.price_minor / 100).toFixed(2) : ""} className="field mt-1" inputMode="decimal" /></label>
        <label className="block">Currency<input name="currency" defaultValue={c?.currency ?? "GHS"} required className="field mt-1" /></label>
      </div>
      <label className="block">Description<textarea name="description" rows={4} defaultValue={c?.description ?? ""} className="field mt-1" /></label>
      <label className="block">Learning objectives (one per line)<textarea name="objectives" rows={4} defaultValue={(c?.objectives ?? []).join("\n")} className="field mt-1" /></label>
      <label className="block">Course content overview<textarea name="content_overview" rows={4} defaultValue={c?.content_overview ?? ""} className="field mt-1" /></label>
      <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={c?.published} className="h-5 w-5" /> Published in the public catalogue</label>
      <button className="btn btn-primary">Save course</button>
    </form>
  );
}
