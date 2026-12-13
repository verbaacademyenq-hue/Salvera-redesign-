import Link from "next/link";
export default function CourseCard({ c }: { c: { id: string; title: string; language: string; level: string; description: string | null } }) {
  const french = c.language === "French";
  return (
    <li className="card card-hover reveal flex flex-col overflow-hidden">
      <div className={`h-1.5 ${french ? "bg-forest" : "bg-navy"}`} />
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-2"><span className={french ? "badge" : "badge-navy"}>{c.language}</span><span className="badge-navy">{c.level}</span></div>
        <h3 className="mt-4 text-xl">{c.title}</h3>
        <p className="mt-2 line-clamp-3 flex-1">{c.description}</p>
        <Link href={`/catalogue/${c.id}`} className="btn btn-outline mt-5">View course</Link>
      </div>
    </li>
  );
}
