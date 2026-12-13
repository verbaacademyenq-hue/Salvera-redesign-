"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
export default function MobileMenu({ nav, account }: { nav: [string, string][]; account: [string, string][] }) {
  const [open, setOpen] = useState(false); const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="lg:hidden">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"}
        className="flex h-11 w-11 items-center justify-center rounded-md border border-slate-300 text-navy">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
      </button>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="absolute inset-x-0 top-full border-b border-slate-200 bg-white px-5 pb-6 pt-2 shadow-lg">
          <ul className="divide-y divide-slate-100">{nav.map(([t, h]) => <li key={h}><Link href={h} className="block py-3.5 text-lg font-semibold text-navy">{t}</Link></li>)}</ul>
          <div className="mt-4 flex gap-3">{account.map(([t, h], i) => <Link key={h} href={h} className={`btn flex-1 ${i === account.length - 1 ? "btn-green" : "btn-outline"}`}>{t}</Link>)}</div>
        </nav>)}
    </div>
  );
}
