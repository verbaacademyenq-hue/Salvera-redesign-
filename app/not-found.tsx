import Link from "next/link";
export default function NotFound() { return (<main className="mx-auto max-w-3xl px-5 py-12"><h1 className="text-3xl">Page not found</h1>
  <p className="mt-3">The page does not exist, or you do not have access to it.</p><Link href="/" className="btn btn-primary mt-4">Go to the homepage</Link></main>); }
