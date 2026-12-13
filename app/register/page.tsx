import AuthForm from "@/components/AuthForm";
import { register } from "../login/actions";
export default function Register() {
  return (<main className="mx-auto max-w-md px-5 py-14"><div className="card p-7"><h1 className="text-4xl">Create your account</h1>
    <AuthForm action={register} label="Create account" withName /></div></main>);
}
