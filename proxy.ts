import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// These pages are public or verify identity in their own request-scoped
// data layer (including the dashboard redirect). Keep actions and all
// other routes on the existing verification path.
export function refreshOnly(method: string, path: string) {
  if (method !== "GET" && method !== "HEAD") return false;
  return /^\/(?:$|(?:roadmaps|start)(?:\/|$))/.test(path) ||
    /^\/(?:dashboard|strategist|(?:competitions|problems)(?:\/[^/]+)?|problems\/sources\/[^/]+|discussions(?:\/[0-9a-f-]{36})?)\/?$/i.test(path);
}

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  if (refreshOnly(request.method, request.nextUrl.pathname)) {
    // Let Supabase renew expiring sessions and forward its cookies. Identity is
    // verified inside the private read, never from the session value here.
    await supabase.auth.getSession();
  } else {
    await supabase.auth.getUser();
  }
  return response;
}
// Public, build-time Learn content must bypass the proxy itself, not merely
// return early inside it. Auth is refreshed in the browser there. Private pages
// and every protected Server Action keep their own server authorization checks.
export const config = { matcher: ["/((?!learn(?:/|$)|robots\\.txt$|sitemap\\.xml$|_next/static|_next/image|favicon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"] };
