import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updatePassword } from "@/app/actions/account";
import { PASSWORD_MESSAGES } from "@/lib/auth-helpers";
import SubmitButton from "@/components/SubmitButton";
export const dynamic = "force-dynamic";
export default async function Reset({ searchParams }: { searchParams: { error?: string } }) {
  const { data: { user } } = await createClient().auth.getUser();
  if (!user) redirect("/forgot-password?error=expired");
  const err = searchParams.error ? PASSWORD_MESSAGES[searchParams.error] ?? PASSWORD_MESSAGES.failed : null;
  return (<main className="mx-auto max-w-md px-5 py-14"><div className="card p-7"><h1 className="text-4xl">Choose a new password</h1>
    <form action={updatePassword} className="mt-6 space-y-4">
      <label className="block">New password<input name="password" type="password" minLength={8} required className="field mt-1" autoComplete="new-password" /></label>
      <label className="block">Confirm password<input name="confirm" type="password" minLength={8} required className="field mt-1" autoComplete="new-password" /></label>
      {err && <p role="alert" className="text-red-700">{err}</p>}
      <SubmitButton className="btn btn-primary w-full">Save password</SubmitButton></form></div></main>);
}
