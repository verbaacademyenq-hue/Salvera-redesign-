import { renderLessonBody } from "@/lib/richtext";
// The only place lesson HTML is injected. Content passes through the allow-list sanitiser first.
export default function LessonBody({ body }: { body: string | null }) {
  const r = renderLessonBody(body);
  if (r.kind === "empty") return <p className="mt-6 text-slate-500">This lesson has no content yet.</p>;
  if (r.kind === "html") return <div className="lesson-body mt-6" dangerouslySetInnerHTML={{ __html: r.html }} />;
  return <div className="lesson-body mt-6 whitespace-pre-wrap">{r.text}</div>;
}
