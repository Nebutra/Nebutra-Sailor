import { Suspense } from "react";
import { CpCard } from "./cp-card";

export const metadata = { title: "你们是哪对" };

export default function CpPage() {
  return (
    <Suspense fallback={null}>
      <CpCard />
    </Suspense>
  );
}
