import type { Metadata } from "next";
import { ProductChrome } from "@/components/shell/product-chrome";
import { requireAuth } from "@/lib/auth";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireAuth();

  return <ProductChrome>{children}</ProductChrome>;
}
