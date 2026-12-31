import { NextResponse, type NextRequest } from "next/server";

/*
 * Server mode only (SITE_SERVER=1, *.server.ts; next.config.ts turns on skipTrailingSlashRedirect there). Pages keep exactly the
 * trailing-slash redirects the static site has (/about-us -> /about-us/ with a 308; a last segment with a dot is a file), so visitors
 * and search engines see no change. /api/ routes answer with or without the slash, so TTR OS can call /api/preview?... and
 * /api/revalidate directly.
 *
 * Draft mode (the cookie only a signed /api/preview link sets): every page is served by app/(site)/draft-preview, which renders on
 * request and reads drafts, so a draft post that was never prerendered opens too. That page checks draft mode again and answers 404
 * without it.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/") || pathname === "/api" || pathname.startsWith("/cms") || pathname.startsWith("/draft-preview")) return NextResponse.next();

  // Like Next.js: a last segment with a dot is a file (outside /.well-known/).
  const last = pathname.replace(/\/+$/, "").split("/").pop() ?? "";
  const isFile = /\.\w+$/.test(last) && !pathname.startsWith("/.well-known/");
  // Plain URLs: a cloned nextUrl would put trailingSlash formatting back on.
  if (isFile && pathname.endsWith("/")) return NextResponse.redirect(new URL(`${pathname.replace(/\/+$/, "")}${search}`, request.url), 308);
  if (!isFile && !pathname.endsWith("/")) return NextResponse.redirect(new URL(`${pathname}/${search}`, request.url), 308);
  if (!isFile && request.cookies.has("__prerender_bypass")) {
    const url = request.nextUrl.clone();
    url.pathname = `/draft-preview${pathname}`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  // Next.js's own assets and the resized pictures are never redirected.
  matcher: ["/((?!_next/|_img/).*)"],
};
