import Link from "next/link";
import { Oddo } from "@/components/oddo";
import { formFor, isMbti, isScene, SCENES } from "@/lib/flow";

export const metadata = { title: "TA 邀请你" };

export default async function JoinPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [t] = (sp.from ?? "").split("~");
  const scene = isScene(sp.s) ? sp.s : "friend";
  if (!isMbti(t)) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <Link href="/" className="underline">邀请链接不完整，自己先玩一次</Link>
      </main>
    );
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))]">
      <span className="font-display text-[28px]">奇偶</span>
      <section className="relative mt-8 flex flex-col items-center text-center">
        <div className="oddkin-glow absolute inset-x-10 top-0 h-56" aria-hidden />
        <Oddo form={formFor(t)} size={210} priority className="relative" />
        <p className="mt-2 text-sm text-[color:var(--muted)]">TA 是</p>
        <p className="font-display text-[56px] leading-none tracking-wider text-you">{t}</p>
        <h1 className="mt-4 font-display text-[30px] leading-tight">
          TA 想知道，你们俩
          <br />
          像哪部剧里的哪一对
        </h1>
      </section>
      <div className="mt-auto flex flex-col gap-3 pt-8">
        <Link
          href={`/start?s=${scene}&from=${encodeURIComponent(sp.from ?? "")}`}
          className="flex h-14 items-center justify-center rounded-full bg-ink text-[17px] font-semibold text-white shadow-[0_14px_30px_-14px_rgb(30_27_38/0.7)]"
        >
          30 秒，对一对 →
        </Link>
        <p className="text-center text-xs text-[color:var(--muted)]">{SCENES.find((s) => s.id === scene)?.label} · 不用注册</p>
      </div>
    </main>
  );
}
