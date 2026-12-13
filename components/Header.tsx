import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NAV, ACCOUNT_LINKS } from "@/lib/site";
import MobileMenu from "@/components/MobileMenu";

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      {/* Placeholder emblem: replace public/logo.svg with the academy logo. */}
      <img src="/logo.svg" alt="" width={46} height={46} className="h-11 w-11 shrink-0" />
      <span className="leading-none">
        <span className={`block font-display text-2xl font-bold tracking-[.14em] ${light ? "text-white" : "text-navy"}`}>SALVERA</span>
        <span className={`mt-1 block text-[.68rem] font-bold uppercase tracking-[.22em] ${light ? "text-emerald-300" : "text-forest"}`}>Language Academy</span>
      </span>
    </span>
  );
}

export default async function Header() {
  let loggedIn = false;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try { const { data } = await createClient().auth.getUser(); loggedIn = !!data.user; } catch { /* treat as logged out */ }
  }
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" aria-label="SALVERA Academy home"><Brand /></Link>
        <nav className="hidden items-center gap-6 text-[.95rem] font-semibold text-navy lg:flex" aria-label="Main">
          {NAV.map(([t, h]) => <Link key={h} href={h} className="py-2 transition hover:text-forest">{t}</Link>)}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          {loggedIn ? <Link href="/dashboard" className="btn btn-primary">My dashboard</Link> : <>
            <Link href="/login" className="font-semibold text-navy hover:text-forest">Log in</Link>
            <Link href="/register" className="btn btn-green">Register</Link></>}
        </div>
        <MobileMenu nav={NAV} account={loggedIn ? [["My dashboard", "/dashboard"]] : ACCOUNT_LINKS} />
      </div>
    </header>
  );
}
