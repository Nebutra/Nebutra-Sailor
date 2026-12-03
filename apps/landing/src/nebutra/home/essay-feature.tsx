import { resolveBlogCover } from "@nebutra/blog";
import { getImageUrl } from "@nebutra/sanity/image";
import { cacheLife } from "next/cache";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { type BlogPostWithSource, getAllPosts, toBlogLanguage } from "@/lib/blog";

/**
 * The Journal is the site's lead, as a16z's media is its front page. Essays
 * are read live from the CMS for the active locale (falling back to English
 * when no localized posts exist yet) and cached hourly.
 */
export const FEATURED = "why-we-build-nebutra";

export async function essays(lang = "en"): Promise<BlogPostWithSource[]> {
  "use cache";
  cacheLife("hours");
  const blogLang = toBlogLanguage(lang);
  const localized = await getAllPosts(blogLang).catch(() => [] as BlogPostWithSource[]);
  if (localized.length > 0 || blogLang === "en") return localized;
  return getAllPosts("en").catch(() => [] as BlogPostWithSource[]);
}

export function coverOf(post: BlogPostWithSource, width: number, height: number) {
  const imageUrl = post.mainImage
    ? getImageUrl(post.mainImage as Parameters<typeof getImageUrl>[0], {
        width,
        height,
        format: "webp",
      })
    : null;
  return resolveBlogCover(post, { alt: `${post.title} cover`, imageUrl });
}

/** Plain data for client lists — no Sanity objects cross the boundary. */
export interface EssayCardData {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  tags: string[];
  cover: { src: string; alt: string };
}

export function toCard(post: BlogPostWithSource): EssayCardData {
  const c = coverOf(post, 900, 506);
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    date: post.date?.slice(0, 10) ?? "",
    tags: post.tags ?? [],
    cover: { src: c.src, alt: c.alt },
  };
}

/** The thesis essay, large. */
export async function EssayFeature({ lang = "en" }: { lang?: string } = {}) {
  const posts = await essays(lang);
  const post = posts.find((p) => p.slug === FEATURED) ?? posts[0];
  if (!post) return null;
  const cover = coverOf(post, 1600, 900);
  const t = await getTranslations({ locale: lang, namespace: "siteShell" });
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group grid grid-cols-1 items-end gap-10 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
    >
      <div className="relative aspect-[16/9] overflow-hidden rounded-[var(--radius-xl)] bg-muted">
        <Image
          src={cover.src}
          alt={cover.alt}
          fill
          sizes="(min-width: 1280px) 55vw, calc(100vw - 64px)"
          className="object-cover motion-safe:transition-transform motion-safe:duration-reveal motion-safe:ease-brand group-hover:scale-[1.02]"
        />
      </div>
      <div>
        <p className="text-sm tabular-nums text-muted-foreground">
          {t("essayLabel", { date: post.date?.slice(0, 10) ?? "" })}
        </p>
        <h2 className="mt-3 font-heading text-4xl tracking-heading text-foreground text-balance md:text-5xl">
          {post.title}
        </h2>
        <p className="mt-4 text-lg text-muted-foreground">{post.excerpt}</p>
      </div>
    </Link>
  );
}
