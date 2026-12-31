/*
 * Server mode only (SITE_SERVER=1, *.server.ts): the same form handler the exported Vercel project runs as an edge function
 * (api/contact.js; a Next.js project doesn't run root api/ functions), so the forms work on a server-mode deployment too.
 * Its env vars and behavior are documented in api/contact.js.
 */
// @ts-expect-error api/contact.js is plain JavaScript (allowJs is off); its default export takes a Request and returns a Response.
import handler from "../../../api/contact.js";

const run = (request: Request): Promise<Response> => handler(request);
export const GET = run;
export const POST = run;
export const runtime = "edge";
