import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { updateName } from "@/app/actions/account";
export default async function Account({ searchParams }: { searchParams: { saved?: string; error?: string } }) {
  const { supabase, user } = await requireUser("/dashboard/account");
  const { data: p } = await supabase.from("profiles").select("full_name,role").eq("id", user.id).maybeSingle();
  return (<main className="mx-auto max-w-3xl px-5 py-12"><Link href="/dashboard" className="underline">Dashboard</Link>
    <h1 className="text-3xl mt-3">Account</h1><p className="mt-2">Email: {user.email}</p>
    <p className="mt-1">Account type: <strong>{!p ? "profile record missing" : p.role === "admin" ? "Administrator" : "Learner"}</strong></p>
    {!p && <p className="mt-1 text-red-700">No profile record exists for this login. The administrator can repair it with supabase/fix-admin.sql.</p>}
    {searchParams.saved && <p className="mt-3 text-forest">Saved.</p>}{searchParams.error && <p className="mt-3 text-red-700">Enter a name of at least 2 characters.</p>}
    <form action={updateName} className="mt-6 space-y-3 max-w-sm"><label className="block">Full name<input name="name" defaultValue={p?.full_name ?? ""} required className="field mt-1" /></label>
      <button className="btn btn-primary">Save name</button></form>
    <p className="mt-8"><Link href="/reset-password" className="btn btn-outline">Change password</Link></p></main>);
}
