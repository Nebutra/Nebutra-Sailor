import {
  buildAuthCenterSignInUrl,
  getAuthCenterOrigin,
  getAuthReturnAllowedHosts,
  isAuthFeatureEnabled,
  sanitizeReturnUrl,
} from "@nebutra/auth";
import { detectEnabledOAuthProviders } from "@nebutra/auth/sign-in/providers";
import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { MagicLinkPanel } from "@/components/auth/magic-link-panel";
import { PasskeyPanel } from "@/components/auth/passkey-panel";
import { SignInForm } from "@/components/auth/sign-in-form";
import { getAuth } from "@/lib/auth";
import { readPreview } from "@/lib/preview";

/**
 * Better Auth multi-app RP: this route always soft-redirects to the brand
 * auth origin so there is a single login entry. Proxy already 307s; this is
 * a belt-and-suspenders fallback if middleware is bypassed.
 */

type SearchParams = {
  returnUrl?: string;
  returnTo?: string;
  redirect?: string;
  identifier?: string;
  providerName?: string;
};

function resolveAppOrigin(headerStore: Headers): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (configured?.startsWith("http")) return configured;
  const xfHost = headerStore.get("x-forwarded-host")?.split(",")[0]?.trim();
  const xfProto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  if (xfHost && !xfHost.startsWith("0.0.0.0") && xfHost !== "127.0.0.1" && xfHost !== "localhost") {
    return `${xfProto}://${xfHost}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || getBrandOrigin("app");
}

async function SignInPageContent({
  params,
  searchParams,
}: {
  params: Promise<{ "sign-in"?: string[] }>;
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const [{ "sign-in": slug }, query, headerStore] = await Promise.all([
    params,
    searchParams,
    headers(),
  ]);
  // First-party hosts (the marketing site's blog, product apps) may be named in
  // full; the auth center checks the same list before it sends anyone back.
  const sanitized = sanitizeReturnUrl(query.returnUrl ?? query.returnTo ?? query.redirect, {
    allowedHosts: getAuthReturnAllowedHosts(),
  });
  const returnUrl = sanitized === "/" ? undefined : sanitized;
  const subroute = slug?.[0];

  // Single entry: funnel to auth-center unless this host IS the auth center.
  const authOrigin = getAuthCenterOrigin();
  const thisOrigin = resolveAppOrigin(headerStore);
  let isAuthCenterHost = false;
  try {
    isAuthCenterHost = new URL(authOrigin).host === new URL(thisOrigin).host;
  } catch {
    isAuthCenterHost = false;
  }
  if (!isAuthCenterHost) {
    // A relative return path belongs to this app, not the auth center.
    const returnTo = returnUrl?.startsWith("/")
      ? `${thisOrigin}${returnUrl}`
      : returnUrl || `${thisOrigin}/workspace`;
    // Preserve subroutes as query only — magic/passkey live on auth-center.
    if (subroute === "magic-link") {
      redirect(
        `${authOrigin.replace(/\/$/, "")}/sign-in/magic-link?returnTo=${encodeURIComponent(returnTo)}`,
      );
    }
    if (subroute === "passkey") {
      redirect(`${authOrigin.replace(/\/$/, "")}/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
    }
    redirect(buildAuthCenterSignInUrl(returnTo));
  }

  // This host is the auth center: a signed-in visitor goes where they were headed.
  if ((await getAuth()).userId) redirect(returnUrl ?? "/workspace");

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined;

  if (subroute === "magic-link") {
    return (
      <AuthSplitLayout>
        <MagicLinkPanel returnUrl={returnUrl} turnstileSiteKey={turnstileSiteKey} />
      </AuthSplitLayout>
    );
  }

  if (subroute === "passkey") {
    return (
      <AuthSplitLayout>
        <PasskeyPanel returnUrl={returnUrl} />
      </AuthSplitLayout>
    );
  }

  const [magicLinkEnabled, passkeyEnabled] = await Promise.all([
    isAuthFeatureEnabled("magicLink"),
    isAuthFeatureEnabled("passkeys"),
  ]);

  return (
    <AuthSplitLayout>
      <SignInForm
        enabledOAuthProviders={detectEnabledOAuthProviders()}
        returnUrl={returnUrl}
        magicLinkEnabled={magicLinkEnabled}
        passkeyEnabled={passkeyEnabled}
        turnstileSiteKey={turnstileSiteKey}
        demoAccount={readPreview().demoAccount}
      />
    </AuthSplitLayout>
  );
}

export default function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ "sign-in"?: string[] }>;
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense>
      <SignInPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
