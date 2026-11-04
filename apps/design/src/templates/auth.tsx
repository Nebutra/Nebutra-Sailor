"use client";

import { Key, Layers, LogoGithub, LogoGoogle, UserPasskey } from "@nebutra/icons";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIcon,
  Avatar,
  Button,
  Checkbox,
  Input,
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  Label,
  Separator,
  StatusDot,
  toast,
} from "@nebutra/ui/primitives";
import { type FormEvent, type ReactNode, useState } from "react";

export interface AuthPageProps {
  /** Which way in. Two routes, one file: /sign-in and /sign-up. */
  mode?: "sign-in" | "sign-up";
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** One page for both ways in: single sign-on first, email second, errors beside their field. */
export function AuthPage({ mode = "sign-in" }: AuthPageProps) {
  const [verifying, setVerifying] = useState<string | null>(null);

  return (
    <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col px-6 py-8 sm:px-10">
        <a
          className="flex w-fit items-center gap-2 font-semibold text-foreground text-sm no-underline"
          href="/"
        >
          <span className="flex size-7 items-center justify-center rounded-[var(--radius-md)] bg-foreground text-background">
            <Layers aria-hidden="true" className="size-4" />
          </span>
          Acme Cloud
        </a>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 py-12">
          {verifying ? (
            <Verify email={verifying} onBack={() => setVerifying(null)} />
          ) : mode === "sign-up" ? (
            <SignUp onCreated={setVerifying} />
          ) : (
            <SignIn />
          )}
        </div>
        <nav aria-label="Legal" className="flex gap-4 text-muted-foreground text-xs">
          <a className="hover:text-foreground" href="/terms">
            Terms
          </a>
          <a className="hover:text-foreground" href="/privacy">
            Privacy
          </a>
        </nav>
      </main>
      <Showcase />
    </div>
  );
}

function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="flex flex-col gap-2">
      <h1 className="text-2xl text-foreground tracking-tight">{title}</h1>
      <p className="text-muted-foreground text-sm">{children}</p>
    </header>
  );
}

function SingleSignOn({ verb }: { verb: string }) {
  const start = (provider: string) =>
    toast(`Opening ${provider}…`, { description: "You come back here once it confirms." });
  return (
    <div className="flex flex-col gap-2">
      <Button
        className="w-full"
        onClick={() => start("GitHub")}
        prefix={<LogoGithub aria-hidden="true" />}
        variant="outline"
      >
        {verb} with GitHub
      </Button>
      <Button
        className="w-full"
        onClick={() => start("Google")}
        prefix={<LogoGoogle aria-hidden="true" />}
        variant="outline"
      >
        {verb} with Google
      </Button>
      <Button
        className="w-full"
        onClick={() => start("your identity provider")}
        prefix={<Key aria-hidden="true" />}
        variant="outline"
      >
        {verb} with SAML SSO
      </Button>
    </div>
  );
}

function Or() {
  return (
    <div className="flex items-center gap-3 text-muted-foreground text-xs">
      <Separator className="flex-1" />
      or with email
      <Separator className="flex-1" />
    </div>
  );
}

function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  const errors = {
    email: tried && !EMAIL.test(email) ? "Enter the email you signed up with." : undefined,
    password: tried && !password ? "Enter your password." : undefined,
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    setFailed(false);
    if (!EMAIL.test(email)) return document.getElementById("email")?.focus();
    if (!password) return document.getElementById("password")?.focus();
    setLoading(true);
    // Hand the credentials to your auth provider here.
    window.setTimeout(() => {
      setLoading(false);
      if (password.length < 8) {
        setFailed(true);
        return;
      }
      toast.success(`Signed in as ${email}`);
    }, 800);
  };

  return (
    <>
      <Heading title="Sign in to Acme Cloud">
        New here?{" "}
        <a className="font-medium text-foreground underline underline-offset-2" href="/sign-up">
          Create an account
        </a>
      </Heading>
      <div className="flex flex-col gap-2">
        <SingleSignOn verb="Continue" />
        <Button
          className="w-full"
          onClick={() => toast("Waiting for your passkey…")}
          prefix={<UserPasskey aria-hidden="true" />}
          variant="ghost"
        >
          Sign in with a passkey
        </Button>
      </div>
      <Or />
      <form className="flex flex-col gap-5" noValidate onSubmit={submit}>
        {failed ? (
          <Alert appearance="light" size="sm" variant="destructive">
            <AlertIcon />
            <AlertContent>
              <AlertDescription role="alert">
                That email and password don't match. Five more tries before a 15-minute pause.
              </AlertDescription>
            </AlertContent>
          </Alert>
        ) : null}
        <Input
          autoComplete="email"
          error={errors.email ?? false}
          id="email"
          label="Email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@company.com"
          type="email"
          value={email}
        />
        <div className="flex flex-col gap-1.5">
          <Input
            autoComplete="current-password"
            error={errors.password ?? false}
            id="password"
            label="Password"
            onChange={(event) => setPassword(event.target.value)}
            revealable
            type="password"
            value={password}
          />
          <a
            className="w-fit text-muted-foreground text-xs underline-offset-2 hover:text-foreground hover:underline"
            href="/forgot-password"
          >
            Forgot your password?
          </a>
        </div>
        <Button className="w-full" loading={loading} type="submit" variant="ink">
          Sign in
        </Button>
      </form>
    </>
  );
}

function SignUp({ onCreated }: { onCreated: (email: string) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [tried, setTried] = useState(false);
  const [loading, setLoading] = useState(false);

  const found: Partial<Record<"name" | "email" | "password" | "terms", string>> = {};
  if (!name.trim()) found.name = "Tell us what to call you.";
  if (!EMAIL.test(email)) found.email = "Enter a work email, like you@company.com.";
  if (password.length < 12) found.password = "Use at least 12 characters.";
  if (!agreed) found.terms = "Accept the terms to create an account.";
  const errors = tried ? found : {};

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    const first = Object.keys(found)[0];
    if (first)
      return document.getElementById(first === "terms" ? "terms" : `signup-${first}`)?.focus();
    setLoading(true);
    window.setTimeout(() => onCreated(email), 800);
  };

  return (
    <>
      <Heading title="Create your account">
        Already have one?{" "}
        <a className="font-medium text-foreground underline underline-offset-2" href="/sign-in">
          Sign in
        </a>
      </Heading>
      <SingleSignOn verb="Sign up" />
      <Or />
      <form className="flex flex-col gap-5" noValidate onSubmit={submit}>
        <Input
          autoComplete="name"
          error={errors.name ?? false}
          id="signup-name"
          label="Name"
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
        <Input
          autoComplete="email"
          error={errors.email ?? false}
          id="signup-email"
          label="Work email"
          onChange={(event) => setEmail(event.target.value)}
          type="email"
          value={email}
        />
        <Input
          autoComplete="new-password"
          description={`At least 12 characters${password ? `, ${Math.max(0, 12 - password.length)} to go` : ""}.`}
          error={errors.password ?? false}
          id="signup-password"
          label="Password"
          onChange={(event) => setPassword(event.target.value)}
          revealable
          type="password"
          value={password}
        />
        <div className="flex flex-col gap-1.5">
          <Checkbox
            aria-invalid={Boolean(errors.terms)}
            checked={agreed}
            id="terms"
            onCheckedChange={setAgreed}
          >
            I agree to the Terms and the Privacy Policy
          </Checkbox>
          {errors.terms ? (
            <p className="font-medium text-destructive-strong text-sm" role="alert">
              {errors.terms}
            </p>
          ) : null}
        </div>
        <Button className="w-full" loading={loading} type="submit" variant="ink">
          Create account
        </Button>
      </form>
    </>
  );
}

function Verify({ email, onBack }: { email: string; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);

  const check = (value: string) => {
    // Any code works here except 000000, so the error state can be seen.
    if (value === "000000") {
      setWrong(true);
      return;
    }
    toast.success("Email confirmed", { description: "Setting up your workspace." });
  };

  return (
    <>
      <Heading title="Check your email">
        We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>. It
        expires in 10 minutes.
      </Heading>
      <div className="flex flex-col gap-2">
        <Label htmlFor="code">Confirmation code</Label>
        <InputOTP
          error={wrong}
          id="code"
          maxLength={6}
          onComplete={check}
          onValueChange={(value) => {
            setCode(value);
            setWrong(false);
          }}
          pattern="^[0-9]+$"
          value={code}
        >
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <InputOTPSlot index={index} key={index} />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {wrong ? (
          <p className="font-medium text-destructive-strong text-sm" role="alert">
            That code is not right. Check the latest email, or send a new one.
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => toast.success("New code sent")} size="sm" variant="outline">
          Send a new code
        </Button>
        <Button onClick={onBack} size="sm" variant="ghost">
          Use another email
        </Button>
      </div>
    </>
  );
}

const FLEET = [
  { name: "checkout-api", detail: "Production · 3m ago", state: "READY" as const },
  { name: "fleet-console", detail: "Building · main", state: "BUILDING" as const },
  { name: "telemetry-ingest", detail: "Production · 1h ago", state: "READY" as const },
];

/** The other half of the screen: what the product does, said once and quietly. */
function Showcase() {
  return (
    <aside
      aria-label="About Acme Cloud"
      className="relative hidden overflow-hidden border-border border-s bg-muted/40 lg:flex lg:flex-col lg:justify-center lg:p-16"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,color-mix(in_oklab,hsl(var(--primary))_16%,transparent),transparent_60%)]"
      />
      <div className="relative mx-auto flex w-full max-w-md flex-col gap-10">
        <ul className="flex flex-col gap-2">
          {FLEET.map((project, index) => (
            <li
              className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-border bg-card px-4 py-3 shadow-sm"
              key={project.name}
              style={{ marginInlineStart: `${index * 1.5}rem` }}
            >
              <StatusDot decorative state={project.state} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium text-foreground text-sm">{project.name}</span>
                <span className="truncate text-muted-foreground text-xs">{project.detail}</span>
              </span>
            </li>
          ))}
        </ul>
        <figure className="flex flex-col gap-4">
          <blockquote className="text-balance text-foreground text-lg leading-relaxed">
            “We deploy forty times a day, and nobody on the team waits for a build any more.”
          </blockquote>
          <figcaption className="flex items-center gap-3 text-sm">
            <Avatar size={32} username="Priya Nair" />
            <span className="flex flex-col">
              <span className="font-medium text-foreground">Priya Nair</span>
              <span className="text-muted-foreground">Platform lead, Acme Robotics</span>
            </span>
          </figcaption>
        </figure>
      </div>
    </aside>
  );
}
