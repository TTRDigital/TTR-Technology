import type { EbNode, RenderCtx } from "@/lib/types";
import { Img } from "@/components/eb/Img";
import { formatDate } from "@/components/eb/PostWidgets";
import { excerpt, pageHref, selectPosts } from "@/components/eb/Posts";
import { Arrow } from "./ui";

/* Blog listings as image cards (same posts and pagination as the live widgets). */
export function PostsV2({ node, ctx }: { node: EbNode; ctx: RenderCtx }) {
  const { list, cur, total } = selectPosts(node, ctx);
  const compact = typeof node.recent === "number" && node.recent > 0;
  return (
    <div className="@container flex flex-col gap-10">
      <div
        className={`grid gap-6 ${compact || list.length < 2 ? "" : list.length === 2 ? "@xl:grid-cols-2" : "@xl:grid-cols-2 @4xl:grid-cols-3"}`}
      >
        {list.map((p, i) => (
          <article
            key={p.slug}
            className={`v2-card group !p-0 overflow-hidden ${compact ? "!flex-row items-center !gap-4 !p-3" : ""}`}
            data-reveal
          >
            {p.image ? (
              <div
                className={`overflow-hidden ${compact ? "h-20 w-24 flex-none rounded-xl" : "aspect-[16/9]"} [&_img]:h-full [&_img]:w-full [&_img]:object-cover [&_img]:transition [&_img]:duration-500 group-hover:[&_img]:scale-105`}
              >
                <Img
                  img={{
                    ...p.image,
                    sizes: compact ? "96px" : "(max-width: 768px) 100vw, 400px",
                  }}
                  priority={i === 0 && !!ctx.hero?.has(node._key)}
                />
              </div>
            ) : null}
            <div
              className={`flex flex-1 flex-col gap-3 ${compact ? "" : "p-6"}`}
            >
              {!compact && p.categories?.[0] ? (
                <span className="v2-eyebrow !text-[0.7rem]">
                  {p.categories[0]}
                </span>
              ) : null}
              <h3
                className={
                  compact
                    ? "text-[0.95rem] font-semibold leading-snug text-navy"
                    : "v2-h3 !text-[1.15rem]"
                }
              >
                <a href={p.path} className="after:absolute after:inset-0">
                  {p.title}
                </a>
              </h3>
              {node.showExcerpt ? (
                <p className={compact ? "line-clamp-2 text-[0.85rem] leading-snug" : "line-clamp-3 text-[0.95rem] leading-relaxed"}>
                  {excerpt(p, typeof node.excerptLength === "number" ? node.excerptLength : undefined)}
                </p>
              ) : null}
              <div className="mt-auto flex items-center justify-between pt-1 text-sm">
                <span>
                  {Array.isArray(node.meta) && (node.meta as string[]).includes("author") && p.author ? `${p.author} · ` : ""}
                  {p.dateText || formatDate(p.date)}
                </span>
                {!compact ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-electric">
                    Read <Arrow />
                  </span>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </div>
      {node.pagination && total > 1 ? (
        <nav
          className="flex flex-wrap items-center justify-center gap-2"
          aria-label="Pagination"
        >
          {cur > 1 ? (
            <a
              className="v2-btn v2-btn-ghost !px-4 !py-2"
              href={pageHref(cur - 1)}
            >
              « Previous
            </a>
          ) : null}
          {Array.from({ length: total }, (_, i) => i + 1).map((n) =>
            n === cur ? (
              <span
                key={n}
                aria-current="page"
                className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand to-electric font-semibold text-white"
              >
                {n}
              </span>
            ) : (
              <a
                key={n}
                className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white font-semibold text-navy hover:border-brand"
                href={pageHref(n)}
              >
                <span className="sr-only">Page </span>
                {n}
              </a>
            ),
          )}
          {cur < total ? (
            <a
              className="v2-btn v2-btn-ghost !px-4 !py-2"
              href={pageHref(cur + 1)}
            >
              Next »
            </a>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
