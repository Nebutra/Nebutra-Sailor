import { Suspense } from "react";
import { IdentityCard } from "./identity-card";

export const metadata = { title: "我的身份卡" };

export default function MePage() {
  return (
    <Suspense fallback={null}>
      <IdentityCard />
    </Suspense>
  );
}
