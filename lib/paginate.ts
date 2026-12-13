export const PAGE_SIZE = 20;
export function pageParams(sp: { page?: string; q?: string }, size = PAGE_SIZE) {
  const page = Math.min(1000, Math.max(1, parseInt(sp.page ?? "1", 10) || 1));
  const q = (sp.q ?? "").replace(/[%,()*\\_]/g, "").trim().slice(0, 60);
  return { page, size, q, from: (page - 1) * size, to: page * size - 1 };
}
export function totalPages(total: number, size = PAGE_SIZE) { return Math.max(1, Math.ceil(total / size)); }
