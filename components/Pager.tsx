import Link from "next/link";
import { totalPages } from "@/lib/paginate";
export function Pager({ page, total, base, params = {} }: { page: number; total: number; base: string; params?: Record<string, string> }) {
  const pages = totalPages(total); if (pages <= 1) return <p className="mt-4 text-sm">{total} result{total === 1 ? "" : "s"}</p>;
  const href = (p: number) => `${base}?${new URLSearchParams({ ...params, page: String(p) }).toString()}`;
  return (<nav className="mt-6 flex flex-wrap items-center gap-3" aria-label="Pagination">
    {page > 1 && <Link href={href(page - 1)} className="btn btn-outline">Previous</Link>}
    <span className="text-sm">Page {page} of {pages} ({total} results)</span>
    {page < pages && <Link href={href(page + 1)} className="btn btn-outline">Next</Link>}</nav>);
}
export function SearchBox({ q, extra = {}, placeholder = "Search" }: { q: string; extra?: Record<string, string>; placeholder?: string }) {
  return (<form method="get" className="mt-4 flex gap-2">{Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    <input name="q" defaultValue={q} placeholder={placeholder} className="field" aria-label={placeholder} /><button className="btn btn-primary">Search</button></form>);
}
