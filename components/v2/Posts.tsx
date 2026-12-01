import type { EbNode, RenderCtx } from "@/lib/types";
import { Img } from "@/components/eb/Img";
import { formatDate } from "@/components/eb/PostWidgets";
import { excerpt, pageHref, selectPosts } from "@/components/eb/Posts";
import { Arrow } from "./ui";

/* Blog listings as image cards (same posts and pagination as the live widgets). */
export function PostsV2({ node, ctx }: { node: EbNode; ctx: RenderCtx }) {
  const { list, cur, total } = selectPosts(node, ctx);
  const compact = (typeof node.recent === "number" && node.recent > 0) || node._compact === true;
  const single = !compact && list.length === 1;
  return (
    <div className="@container flex w-full flex-col gap-12">
      <div className={compact ? "flex flex-col" : single ? "" : `grid gap-x-7 gap-y-10 ${list.length === 2 ? "@xl:grid-cols-2" : list.length === 4 || list.length === 8 ? "@xl:grid-cols-2 @5xl:grid-cols-4" : "@xl:grid-cols-2 @4xl:grid-cols-3"}`}>
        {list.map((p, i) => {
          const meta = `${Array.isArray(node.meta) && (node.meta as string[]).includes("author") && p.author ? `${p.author} · ` : ""}${p.dateText || formatDate(p.date)}`;
          if (compact)
            return (
              <article key={p.slug} className="v2-post-sm group relative flex items-center gap-4 border-t border-line py-4 last:border-b [.v2-dark_&]:border-white/12">
                {p.image ? (
                  <div className="v2-media h-[4.5rem] w-24 flex-none !rounded-xl">
                    <Img img={{ ...p.image, sizes: "96px" }} />
                  </div>
                ) : null}
                <div className="min-w-0">
                  <h3 className="line-clamp-2 text-[0.9688rem] font-semibold leading-snug text-navy transition group-hover:text-electric [.v2-dark_&]:text-white [.v2-dark_&]:group-hover:text-brand-2">
                    <a href={p.path} className="after:absolute after:inset-0">
                      {p.title}
                    </a>
                  </h3>
                  <p className="mt-1 text-[0.8125rem] text-muted [.v2-dark_&]:text-white/60">{meta}</p>
                </div>
              </article>
            );
          return (
            <article key={p.slug} className={single ? "group relative flex flex-col gap-6 @3xl:grid @3xl:grid-cols-2 @3xl:items-center @3xl:gap-10" : "v2-card group"} data-reveal>
              {p.image ? (
                <div className={`${single ? "v2-media" : "overflow-hidden"} aspect-[16/10] [&_img]:h-full [&_img]:w-full [&_img]:object-cover [&_img]:transition [&_img]:duration-700 group-hover:[&_img]:scale-[1.04]`}>
                  <Img
                    img={{ ...p.image, sizes: single ? "(max-width: 768px) 100vw, 600px" : "(max-width: 768px) 100vw, 400px" }}
                    priority={i === 0 && !!ctx.hero?.has(node._key)}
                  />
                </div>
              ) : null}
              <div className={single ? "flex flex-1 flex-col gap-3" : "v2-card-body"}>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-muted [.v2-dark_&]:text-white/60">
                  {p.categories?.[0] ? <span className="v2-tag">{p.categories[0]}</span> : null}
                  <span>{meta}</span>
                </p>
                <h3 className={single ? "v2-h2 !text-[clamp(1.5rem,2.4vw,2.125rem)]" : "v2-h4 !text-[1.1875rem]"}>
                  <a href={p.path} className="transition after:absolute after:inset-0 group-hover:text-electric [.v2-dark_&]:group-hover:text-brand-2">
                    {p.title}
                  </a>
                </h3>
                {node.showExcerpt ? (
                  <p className={`text-[0.9688rem] leading-relaxed ${single ? "line-clamp-4" : "line-clamp-3"}`}>
                    {excerpt(p, typeof node.excerptLength === "number" ? node.excerptLength : undefined)}
                  </p>
                ) : null}
                <span className="v2-more mt-auto pt-1">
                  Read article <Arrow />
                </span>
              </div>
            </article>
          );
        })}
      </div>
      {node.pagination && total > 1 ? (
        <nav className="flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
          {cur > 1 ? (
            <a className="v2-btn v2-btn-ghost v2-btn-sm" href={pageHref(cur - 1)}>
              Previous
            </a>
          ) : null}
          {Array.from({ length: total }, (_, i) => i + 1).map((n) =>
            n === cur ? (
              <span key={n} aria-current="page" className="grid h-10 w-10 place-items-center rounded-full bg-navy font-semibold text-white">
                {n}
              </span>
            ) : (
              <a key={n} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white font-semibold text-navy transition hover:border-navy" href={pageHref(n)}>
                <span className="sr-only">Page </span>
                {n}
              </a>
            ),
          )}
          {cur < total ? (
            <a className="v2-btn v2-btn-ghost v2-btn-sm" href={pageHref(cur + 1)}>
              Next
            </a>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
