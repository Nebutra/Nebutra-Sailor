import type { Metadata } from "next";
import { PreviewShell } from "@/components/preview/preview-shell";
import { ProductChrome } from "@/components/shell/product-chrome";
import { getAuth } from "@/lib/auth";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * /welcome is open signed in or out. Signed in, it sits in the product chrome
 * like every other page; signed out, in the same shell with a sign-in action
 * where the account row goes.
 */
export default async function WelcomeLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await getAuth();
  return userId ? (
    <ProductChrome>{children}</ProductChrome>
  ) : (
    <PreviewShell>{children}</PreviewShell>
  );
}
