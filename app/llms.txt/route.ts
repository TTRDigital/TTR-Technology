import { getRoutes, seoOf } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";

/*
 * /llms.txt (llmstxt.org): a short plain list of the site's pages for AI assistants (TTR-5612). Built from each page's own SEO
 * title and description, so it says nothing the site does not already say. Noindex and legal pages are left out. Written at build
 * time, like the sitemap.
 */
export const dynamic = "force-static";

const GROUPS: [string, (path: string, kind: string) => boolean][] = [
  ["Pages", (p, k) => k === "page" || k === "theme"],
  ["Blog", (_p, k) => k === "post"],
  ["Datasheets", (_p, k) => k === "datasheet"],
  ["Whitepapers", (_p, k) => k === "whitepaper"],
];

export async function GET() {
  const rows = (await getRoutes())
    .map((r) => ({ path: r.path, kind: r.kind, seo: seoOf(r) as { title?: string; description?: string; robots?: string } }))
    .filter((r) => r.seo.title && !/noindex/i.test(r.seo.robots ?? "") && !/privacy|terms|cookie|accessibility|sitemap/i.test(r.path) && !/\/page\/\d+\/$/.test(r.path));
  const home = rows.find((r) => r.path === "/");
  const line = (r: (typeof rows)[number]) => `- [${r.seo.title!.trim()}](${absoluteUrl(r.path)})${r.seo.description ? `: ${r.seo.description.trim()}` : ""}`;
  const body = [
    "# TTR Technology",
    "",
    ...(home?.seo.description ? [`> ${home.seo.description.trim()}`, ""] : []),
    ...GROUPS.flatMap(([name, test]) => {
      const list = rows.filter((r) => test(r.path, r.kind)).sort((a, b) => (a.path === "/" ? -1 : b.path === "/" ? 1 : a.path.localeCompare(b.path)));
      return list.length ? [`## ${name}`, "", ...list.map(line), ""] : [];
    }),
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
