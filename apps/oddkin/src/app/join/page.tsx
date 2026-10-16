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
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-white px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))]">
      <span className="w-fit rounded-md bg-you px-1.5 py-0.5 text-[13px] font-bold text-white">奇偶</span>
      <div className="mt-6 rounded-[8px] bg-[#fff4ee] pt-4">
        <Oddo form={formFor(t)} size={230} priority className="mx-auto" />
      </div>
      <h1 className="mt-5 text-[22px] font-bold leading-snug">一个 {t} 邀请你：看看你们像哪部剧里的哪一对</h1>
      <p className="mt-2 text-[14px] text-[#666]">{SCENES.find((s) => s.id === scene)?.label} · 30 秒 · 不用注册 · 答完之前看不到 TA 的选择</p>
      <Link
        href={`/start?s=${scene}&from=${encodeURIComponent(sp.from ?? "")}`}
        className="mt-auto flex h-11 items-center justify-center rounded-full bg-you text-[15px] font-semibold text-white"
      >
        开始
      </Link>
    </main>
  );
}
