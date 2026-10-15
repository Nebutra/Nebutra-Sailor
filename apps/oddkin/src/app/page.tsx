import Link from "next/link";
import { Oddo } from "@/components/oddo";
import { SCENES } from "@/lib/flow";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))]">
      <header className="flex items-end gap-1.5">
        <span className="font-display text-[34px] leading-none">奇偶</span>
        <span className="pb-0.5 text-xs font-medium tracking-[0.2em] text-[color:var(--muted)]">ODDKIN</span>
      </header>

      <section className="relative mt-6 flex items-end justify-center">
        <div className="oddkin-glow absolute inset-x-6 bottom-6 top-10" aria-hidden />
        <Oddo form="cloud" size={190} priority className="relative -mr-8" />
        <Oddo form="butter" size={176} priority className="relative" />
      </section>

      <h1 className="mt-4 text-center font-display text-[42px] leading-[1.08]">
        一个人是奇，
        <br />
        两个人是<span className="text-you">偶</span>。
      </h1>
      <p className="mt-3 text-center text-[15px] text-[color:var(--muted)]">你、TA、你们追的角色，在同一张人格地图上</p>

      <div className="mt-auto flex flex-col gap-4 pt-8">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {SCENES.map((s, i) => (
            <Link
              key={s.id}
              href={`/start?s=${s.id}`}
              className={`shrink-0 rounded-2xl px-5 py-3 text-[15px] font-medium shadow-[0_1px_0_rgb(0_0_0/0.04),0_8px_20px_-12px_rgb(120_80_40/0.35)] transition-transform active:scale-95 ${i === 0 ? "bg-ink text-white" : "bg-white"}`}
            >
              {s.label}
            </Link>
          ))}
        </div>
        <Link
          href="/start?s=friend"
          className="flex h-14 items-center justify-center gap-2 rounded-full bg-ink text-[17px] font-semibold text-white shadow-[0_14px_30px_-14px_rgb(30_27_38/0.7)] transition-transform active:scale-[0.98]"
        >
          开始，只要 30 秒 <span aria-hidden>→</span>
        </Link>
        <p className="text-center text-xs text-[color:var(--muted)]">不用注册</p>
      </div>
    </main>
  );
}
