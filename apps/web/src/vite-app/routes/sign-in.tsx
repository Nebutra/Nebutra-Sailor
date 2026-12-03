import { buildAuthCenterSignInUrl, getAuthCenterOrigin } from "@nebutra/auth/client";
import { BrandMark, BrandWordmark } from "@nebutra/brand";
import { Button, Field, Input, Skeleton } from "@nebutra/ui/primitives";
import { createRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { APP_HOME } from "@/vite-app/app-shell";
import { sessionQueryOptions, useSessionScopeChanged } from "@/vite-app/auth-provider";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";
import { sanitizeReturnTo } from "@/vite-app/navigation-helpers";
import {
  DEMO_ACCOUNT,
  describeError,
  hasDemoAccount,
  postAuth,
  signInWithDemoAccount,
} from "@/vite-app/preview-auth";
import { isLocalPreview } from "@/vite-app/preview-capabilities";
import { rootRoute } from "./__root";

/**
 * Where sign-in happens.
 *
 * A deployment with a separate auth center names it in VITE_AUTH_URL (on a
 * first-party production host @nebutra/auth forces it regardless), and the
 * app hands sign-in over to it. Without one — every fresh project and every
 * local preview — the auth center is the app's own origin: Better Auth answers
 * on /api/auth, and this page signs in there.
 */
function resolveExternalAuthCenter(): string | null {
  const appOrigin = window.location.origin;
  const center = getAuthCenterOrigin(
    { NEXT_PUBLIC_AUTH_URL: import.meta.env.VITE_AUTH_URL },
    appOrigin,
  );
  return center === appOrigin ? null : center;
}

type Mode = "sign-in" | "sign-up";

interface SignInSearch {
  mode?: Mode;
  returnTo?: string;
}

function parseSignInSearch(search: Record<string, unknown>): SignInSearch {
  const mode: Mode | undefined =
    search.mode === "sign-up" ? "sign-up" : search.mode === "sign-in" ? "sign-in" : undefined;
  const rawReturnTo = search.returnTo;
  const returnTo =
    typeof rawReturnTo === "string" && rawReturnTo.trim()
      ? sanitizeReturnTo(rawReturnTo, APP_HOME)
      : undefined;
  return {
    ...(mode ? { mode } : {}),
    ...(returnTo ? { returnTo } : {}),
  };
}

function authenticate(mode: Mode, email: string, password: string, name: string) {
  return mode === "sign-up"
    ? postAuth("sign-up/email", { email, password, name: name || email.split("@")[0] || email })
    : postAuth("sign-in/email", { email, password });
}

function SignInForm() {
  const search = signInRoute.useSearch();
  const mode: Mode = search.mode === "sign-up" ? "sign-up" : "sign-in";
  const targetPath = sanitizeReturnTo(search.returnTo, APP_HOME);
  const t = useAppCopy("signIn");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const sessionScopeChanged = useSessionScopeChanged();
  const navigate = useNavigate();

  // Read the new session in place, then navigate via the router preserving returnTo.
  const finish = async () => {
    await sessionScopeChanged();
    await navigate({ to: targetPath });
  };

  const toggleMode = () => {
    const nextMode: Mode = mode === "sign-in" ? "sign-up" : "sign-in";
    setError(null);
    void navigate({
      to: "/sign-in",
      search: {
        mode: nextMode,
        ...(search.returnTo ? { returnTo: search.returnTo } : {}),
      },
      replace: true,
    });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const failure = await authenticate(mode, email, password, name).catch(describeError);
    setPending(false);
    if (failure) setError(failure);
    else await finish();
  };

  const continueWithDemoAccount = async () => {
    setPending(true);
    setError(null);
    const failure = await signInWithDemoAccount();
    setPending(false);
    if (failure) setError(failure);
    else await finish();
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-background px-6 py-12 text-foreground">
      <section className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-glass-sm sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <Link to={APP_HOME} className="inline-flex items-center gap-2 text-foreground">
            <BrandMark size={20} />
            <BrandWordmark height={15} />
          </Link>
          {isLocalPreview() ? (
            <Link
              to="/welcome"
              className="shrink-0 whitespace-nowrap text-xs text-neutral-11 transition-colors hover:text-foreground"
            >
              {t("backToWelcome")}
            </Link>
          ) : null}
        </div>

        <h1 className="mt-6 text-2xl tracking-tight text-foreground">
          {mode === "sign-in" ? t("signInTitle") : t("signUpTitle")}
        </h1>
        <p className="mt-1.5 text-sm text-neutral-11">{t("subtitle")}</p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          {mode === "sign-up" ? (
            <Field label={t("nameLabel")} htmlFor="name">
              <Input
                id="name"
                name="name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
          ) : null}
          <Field label={t("emailLabel")} htmlFor="email">
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field label={t("passwordLabel")} htmlFor="password">
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          {error ? (
            <p role="alert" className="text-sm text-destructive-strong">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            variant="ink"
            className="w-full"
            loading={pending}
            disabled={pending}
          >
            {pending
              ? mode === "sign-in"
                ? t("signInSubmitting")
                : t("signUpSubmitting")
              : mode === "sign-in"
                ? t("signInSubmit")
                : t("signUpSubmit")}
          </Button>
        </form>

        <Button type="button" variant="ghost" className="mt-3 w-full" onClick={toggleMode}>
          {mode === "sign-in" ? t("switchToSignUp") : t("switchToSignIn")}
        </Button>

        {hasDemoAccount() ? (
          <div className="mt-6 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={pending}
              onClick={() => void continueWithDemoAccount()}
            >
              {t("demoButton")}
            </Button>
            <p className="mt-2 font-mono text-xs tabular-nums text-neutral-11">
              {t("demoHint")}: {DEMO_ACCOUNT.email} / {DEMO_ACCOUNT.password}
            </p>
          </div>
        ) : null}
      </section>
    </main>
  );
}

function SignInRoute() {
  const [externalCenter] = useState(resolveExternalAuthCenter);
  const search = signInRoute.useSearch();
  const targetPath = sanitizeReturnTo(search.returnTo, APP_HOME);
  const t = useAppCopy("signIn");

  useEffect(() => {
    if (!externalCenter) return;
    const returnTo = `${window.location.origin}${targetPath}`;
    window.location.replace(
      buildAuthCenterSignInUrl(returnTo, { NEXT_PUBLIC_AUTH_URL: externalCenter }),
    );
  }, [externalCenter, targetPath]);

  if (externalCenter) {
    return (
      <main className="grid min-h-dvh place-items-center bg-background px-6 text-foreground">
        <section
          aria-busy="true"
          className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-glass-sm"
        >
          <p className="text-base font-medium text-foreground">{t("redirectingTitle")}</p>
          <p className="text-sm text-neutral-11">{t("redirectingBody")}</p>
          <Skeleton width="100%" height={40} className="rounded-lg" />
        </section>
      </main>
    );
  }
  return <SignInForm />;
}

export const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-in",
  validateSearch: parseSignInSearch,
  // A signed-in visitor returns straight to `returnTo` (or workspace home).
  beforeLoad: async ({ context, search }) => {
    const session = await context.queryClient
      .ensureQueryData(sessionQueryOptions())
      .catch(() => null);
    if (session?.user) {
      throw redirect({ to: sanitizeReturnTo(search.returnTo, APP_HOME) });
    }
  },
  component: SignInRoute,
});
