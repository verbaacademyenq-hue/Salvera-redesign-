"use client";
import { useFormState, useFormStatus } from "react-dom";
function Submit({ label }: { label: string }) { const { pending } = useFormStatus(); return <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Please wait" : label}</button>; }
export default function AuthForm({ action, label, withName, next, emailOnly }: { action: any; label: string; withName?: boolean; next?: string; emailOnly?: boolean }) {
  const [s, formAction] = useFormState(action, null as any);
  return (
    <form action={formAction} className="mt-6 space-y-4 max-w-sm">
      {withName && <label className="block">Full name<input name="name" required className="field mt-1" autoComplete="name" /></label>}
      <label className="block">Email<input name="email" type="email" required className="field mt-1" autoComplete="email" /></label>
      {!emailOnly && <label className="block">Password<input name="password" type="password" required minLength={8} className="field mt-1" autoComplete={withName ? "new-password" : "current-password"} /></label>}
      {next && <input type="hidden" name="next" value={next} />}
      <div aria-live="polite">{s?.error && <p className="text-red-700">{s.error}</p>}{s?.ok && <p className="text-forest">{s.ok}</p>}</div>
      <Submit label={label} />
    </form>
  );
}
