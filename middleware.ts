import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/learn", "/admin"];

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return res;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const path = req.nextUrl.pathname;
  // Auth emails that land on any other page (e.g. the site root when the redirect is not allow-listed) are forwarded to the callback.
  const sp = req.nextUrl.searchParams;
  if (path !== "/auth/callback" && (sp.has("code") || sp.has("token_hash"))) {
    const u = req.nextUrl.clone(); u.pathname = "/auth/callback"; return NextResponse.redirect(u);
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user && PROTECTED.some((p) => path.startsWith(p))) {
    const u = req.nextUrl.clone(); u.pathname = "/login"; u.searchParams.set("next", path);
    return NextResponse.redirect(u);
  }
  if (user && path.startsWith("/admin")) {
    const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (p?.role !== "admin") return NextResponse.redirect(new URL("/dashboard?notice=not-admin", req.url));
  }
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|webp)$|__forms.html).*)"] };
