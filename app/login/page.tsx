import AuthForm from "@/components/AuthForm";
import { login } from "./actions";
import Link from "next/link";
export default function Login({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  return (<main className="mx-auto max-w-md px-5 py-14"><div className="card p-7"><h1 className="text-4xl">Log in</h1>
    {searchParams.error === "link" && <p className="mt-3 text-red-700">That link is invalid or has expired. Request a new one.</p>}
    <AuthForm action={login} label="Log in" next={searchParams.next} />
    <p className="mt-4"><Link href="/forgot-password" className="underline">Forgot your password?</Link></p></div></main>);
}
