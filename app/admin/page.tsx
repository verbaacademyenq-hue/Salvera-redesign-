import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
const items = [["Review payments", "/admin/payments"], ["Courses and lessons", "/admin/courses"], ["Enrolments and progress", "/admin/enrolments"], ["Learners", "/admin/learners"], ["Certificates", "/admin/certificates"], ["Enquiries", "/admin/enquiries"]];
export default async function Admin() {
  await requireAdmin();
  return (<main className="mx-auto max-w-3xl px-5 py-12"><h1 className="text-4xl">Administration</h1>
    <ul className="mt-6 grid gap-3 sm:grid-cols-2">{items.map(([t, h]) => <li key={h}><Link href={h} className="btn btn-primary w-full">{t}</Link></li>)}</ul></main>);
}
