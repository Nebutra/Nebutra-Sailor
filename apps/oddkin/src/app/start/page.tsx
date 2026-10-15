import { Suspense } from "react";
import { StartFlow } from "./start-flow";

export const metadata = { title: "开始" };

export default function StartPage() {
  return (
    <Suspense fallback={null}>
      <StartFlow />
    </Suspense>
  );
}
