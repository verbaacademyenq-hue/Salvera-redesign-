import { requireUser } from "@/lib/auth";
import { updatePassword } from "@/app/actions/account";
export default async function Reset({ searchParams }: { searchParams: { error?: string } }) {
  await requireUser("/reset-password");
  return (<main className="mx-auto max-w-md px-5 py-14"><div className="card p-7"><h1 className="text-4xl">Choose a new password</h1>
    <form action={updatePassword} className="mt-6 space-y-4 max-w-sm">
      <label className="block">New password<input name="password" type="password" minLength={8} required className="field mt-1" autoComplete="new-password" /></label>
      <label className="block">Confirm password<input name="confirm" type="password" minLength={8} required className="field mt-1" autoComplete="new-password" /></label>
      {searchParams.error && <p className="text-red-700">Passwords must match and be at least 8 characters.</p>}
      <button className="btn btn-primary w-full">Save password</button></form></div></main>);
}
