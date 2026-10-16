import Link from "next/link";
import type { ReactNode } from "react";

/** Note-detail top bar (xhs-detail-1): back, author avatar + name, outline pill on the right. */
export function NoteTopBar({ action }: { action: { href: string; label: string } }) {
  return (
    <header className="sticky top-0 z-30 bg-white pt-[env(safe-area-inset-top)]">
      <div className="flex h-[52px] items-center gap-2.5 px-4">
        <Link href="/" aria-label="返回首页" className="-ml-1 grid size-8 place-items-center text-[26px] font-light leading-none text-ink">
          ‹
        </Link>
        <img src="/oddo/cloud.png" alt="" className="size-9 rounded-full bg-[#fff1ea] object-contain p-0.5" />
        <span className="flex-1 truncate text-[15px] text-ink">奇偶</span>
        <Link href={action.href} className="grid h-[28px] place-items-center rounded-full border border-you px-4 text-[14px] font-medium text-you">
          {action.label}
        </Link>
      </div>
    </header>
  );
}

/** Title 18–20pt bold, body 16pt / 1.6, topic tags in the accent, quiet meta line. */
export function NoteText({ title, children, tags, meta }: { title: ReactNode; children?: ReactNode; tags: string[]; meta: ReactNode }) {
  return (
    <div className="px-4 pt-3.5">
      <h1 className="text-[19px] font-bold leading-[1.45] text-ink">{title}</h1>
      {children && <div className="mt-2 space-y-1.5 text-[16px] leading-[1.6] text-[#333]">{children}</div>}
      <p className="mt-1.5 flex flex-wrap gap-x-1.5 text-[16px] leading-[1.6] text-you">
        {tags.map((t) => (
          <span key={t}>#{t}</span>
        ))}
      </p>
      <p className="mt-3 text-[12px] leading-relaxed text-[#999]">{meta}</p>
    </div>
  );
}

/** `#` topics allow no spaces or punctuation. */
export const topic = (s: string | undefined) => (s ?? "").replace(/（.*）/, "").replace(/[\s：:·、，,。!！?？]/g, "");
