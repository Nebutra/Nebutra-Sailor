"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Text-only tab bar with a centre accent "+" (the Xiaohongshu pattern). Only real destinations. */
export function BottomNav() {
  const path = usePathname();
  const [me, setMe] = useState("/start");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("oddkin:me");
      if (saved) setMe(`/me?${saved}`);
    } catch {
      // storage blocked — "我" falls back to starting the flow
    }
  }, []);
  const tab = (href: string, label: string, on: boolean) => (
    <Link href={href} className={`flex-1 text-center text-[16px] ${on ? "font-semibold text-ink" : "text-muted"}`}>
      {label}
    </Link>
  );
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur" aria-label="主导航">
      <div className="mx-auto flex h-[52px] max-w-[480px] items-center px-6">
        {tab("/", "首页", path === "/")}
        <Link href="/start" aria-label="测一测" className="mx-6 grid h-[34px] w-[46px] place-items-center rounded-[10px] bg-you text-2xl font-light leading-none text-white">
          +
        </Link>
        {tab(me, "我", path.startsWith("/me"))}
      </div>
    </nav>
  );
}
