"use server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { composeMessage } from "@/lib/enquiry";

const schema = z.object({
  name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(200),
  language: z.string().trim().max(80), level: z.string().trim().max(80), interest: z.string().trim().max(80),
  message: z.string().trim().min(10).max(2000),
});
// Stores the enquiry in the Supabase `enquiries` table (visible in Admin > Enquiries).
// The same enquiry is also posted to Netlify Forms by the browser, which emails it to the academy inbox.
export async function submitEnquiry(_: unknown, fd: FormData): Promise<{ ok: true } | { error: string }> {
  if (fd.get("bot-field")) return { ok: true }; // honeypot
  const p = schema.safeParse(Object.fromEntries(["name", "email", "language", "level", "interest", "message"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) return { error: "Please complete your name, a valid email and a message of at least 10 characters." };
  const { name, email, language, level, interest, message } = p.data;
  const { error } = await createClient().from("enquiries").insert({ name, email, message: composeMessage({ language, level, interest, message }) });
  return error ? { error: "Your enquiry could not be saved." } : { ok: true };
}
