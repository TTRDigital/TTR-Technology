// Vercel only: answers every address that is no page or file with the site's "Page not found"
// page and a real 404 status (vercel.json sends unknown addresses here). On SiteGround
// .htaccess does this (ErrorDocument).
export const config = { runtime: "edge" };

export default async function handler(request) {
  const headers = { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" };
  try {
    const page = await fetch(new URL("/404.html", request.url));
    if (page.ok) return new Response(page.body, { status: 404, headers });
  } catch {
    // fall through to the plain answer
  }
  return new Response("<!doctype html><title>Page not found</title><h1>Page not found</h1><p><a href=\"/\">Home</a></p>", { status: 404, headers });
}
