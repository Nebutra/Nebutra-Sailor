"use client";

import { ArrowRight } from "@nebutra/icons";
import { Button } from "@nebutra/ui/primitives";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

/**
 * One click into the product with the account the local preview database
 * seeds. Rendered only while `pnpm dev` says that account exists.
 */
export function DemoSignInButton({
  email,
  password,
  returnTo = "/welcome",
  size = "lg",
}: {
  email: string;
  password: string;
  returnTo?: string;
  size?: "sm" | "default" | "lg";
}) {
  const t = useTranslations("preview");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        setError(body?.message ?? t("demoFailed", { status: response.status }));
        setPending(false);
        return;
      }
      // A full navigation: the server reads the new session cookie, and the
      // signed-in chrome renders around the page.
      router.replace(returnTo);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        variant="ink"
        size={size}
        disabled={pending}
        onClick={() => void signIn()}
        suffix={<ArrowRight />}
      >
        {pending ? t("demoSigningIn") : t("demoSignIn")}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive-strong">
          {error}
        </p>
      ) : null}
    </div>
  );
}
