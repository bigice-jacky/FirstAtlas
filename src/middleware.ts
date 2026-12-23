import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, ROOT_REDIRECT_HEADERS, decideRootLocale } from "@/lib/locale-redirect";

/**
 * Only the bare root `/` is redirected; `/zh-Hant/*` and `/en/*` are never touched.
 * Next compiles `matcher: ["/"]` to also match `/index`, `/index.json` and
 * `/_next/data/<build>/index.json`, so the pathname is checked again here. Next normalizes a
 * data request's pathname to `/`, so data requests (a `buildId` on `nextUrl`, or the
 * `x-nextjs-data` header Next's adapter keys on) are passed through as well.
 */
export function middleware(request: NextRequest) {
  const { pathname, buildId } = request.nextUrl;
  if (pathname !== "/" || buildId || request.headers.has("x-nextjs-data")) return NextResponse.next();
  const locale = decideRootLocale({
    cookie: request.cookies.get(LOCALE_COOKIE)?.value,
    acceptLanguage: request.headers.get("accept-language"),
    country: request.headers.get("cf-ipcountry") ?? request.headers.get("x-vercel-ip-country"),
  });
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}`;
  const response = NextResponse.redirect(url, 307);
  for (const [key, value] of Object.entries(ROOT_REDIRECT_HEADERS)) response.headers.set(key, value);
  return response;
}

export const config = { matcher: ["/"] };
