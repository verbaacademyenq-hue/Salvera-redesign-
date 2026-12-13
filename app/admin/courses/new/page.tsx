import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import CourseForm from "@/components/CourseForm";
export default async function NewCourse({ searchParams }: { searchParams: { error?: string } }) {
  await requireAdmin();
  return (<main className="mx-auto max-w-3xl px-5 py-12"><Link href="/admin/courses" className="underline">Courses</Link>
    <h1 className="text-3xl mt-3">New course</h1>{searchParams.error && <p className="mt-3 text-red-700">Check the fields and try again.</p>}<CourseForm /></main>);
}
