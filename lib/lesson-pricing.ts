import { adminClient } from "@/lib/supabase/admin";

export async function getLessonPriceUsd(courseId: string, lessonId: string): Promise<number> {
  const db = adminClient();
  if (!db) throw new Error("Secure course pricing is unavailable.");

  const { data: course, error: courseError } = await db
    .from("courses")
    .select("price,currency,published")
    .eq("id", courseId)
    .single();

  if (courseError || !course || !course.published ||
      course.currency !== "USD" || !Number.isFinite(Number(course.price)) ||
      Number(course.price) <= 0) {
    throw new Error("The course price could not be verified.");
  }

  const { data: lessons, error: lessonsError } = await db
    .from("lessons")
    .select("id,sequence_no")
    .eq("course_id", courseId)
    .eq("published", true)
    .order("sequence_no", { ascending: true });

  if (lessonsError || !lessons?.length) {
    throw new Error("Published course lessons could not be verified.");
  }

  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  if (index < 0) throw new Error("This lesson is not published in the selected course.");

  const totalCents = Math.round(Number(course.price) * 100);
  const baseCents = Math.floor(totalCents / lessons.length);
  const remainder = totalCents % lessons.length;
  const lessonCents = baseCents + (index < remainder ? 1 : 0);

  if (lessonCents <= 0) throw new Error("The calculated lesson price is invalid.");
  return lessonCents / 100;
}
