import AuthForm from "@/components/AuthForm";
import { forgotPassword } from "../login/actions";
export default function Forgot({ searchParams }: { searchParams: { error?: string } }) {
  return (<main className="mx-auto max-w-md px-5 py-14"><div className="card p-7"><h1 className="text-4xl">Reset your password</h1>
    {searchParams.error === "expired" && <p role="alert" className="mt-3 text-red-700">That reset link has expired or was already used. Request a new one below.</p>}
    <p className="mt-3">Enter your email and we will send a reset link.</p><AuthForm action={forgotPassword} label="Send reset link" emailOnly /></div></main>);
}
