import Link from "next/link";
import { Brand } from "@/components/Header";
import { NAV, FOOTER_LEGAL, SITE } from "@/lib/site";
export default function Footer() {
  return (
    <footer className="on-dark bg-deep text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-12">
        <div className="md:col-span-5"><Brand light />
          <p className="mt-5 max-w-sm">An online academy for English and French, with structured courses from Pre-A1 to B2 and dedicated examination preparation.</p>
          <Link href="/contact" className="btn btn-light mt-6">Make an enquiry</Link></div>
        <nav className="md:col-span-3" aria-label="Academy"><h2 className="font-display text-lg text-white">Academy</h2>
          <ul className="mt-4 space-y-2">{NAV.map(([t, h]) => <li key={h}><Link href={h} className="hover:text-white">{t}</Link></li>)}</ul></nav>
        <nav className="md:col-span-4" aria-label="Learners"><h2 className="font-display text-lg text-white">Learners</h2>
          <ul className="mt-4 space-y-2"><li><Link href="/login" className="hover:text-white">Log in</Link></li><li><Link href="/register" className="hover:text-white">Create an account</Link></li><li><Link href="/dashboard" className="hover:text-white">My dashboard</Link></li></ul>
          {SITE.publicEmail && <p className="mt-5"><a href={`mailto:${SITE.publicEmail}`} className="underline hover:text-white">{SITE.publicEmail}</a></p>}</nav>
      </div>
      <div className="border-t border-white/10"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-sm">
        <p>© {new Date().getFullYear()} SALVERA Academy. All rights reserved.</p>
        <ul className="flex gap-5">{FOOTER_LEGAL.map(([t, h]) => <li key={h}><Link href={h} className="hover:text-white">{t}</Link></li>)}</ul></div></div>
    </footer>
  );
}
