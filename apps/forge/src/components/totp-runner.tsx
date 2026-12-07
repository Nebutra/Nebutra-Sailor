"use client";

import {
  buildOtpAuthUri,
  computeTotpWebCrypto,
  formatBase32Groups,
  formatOtpDisplay,
  generateRandomBase32Secret,
  parseOtpAuthInput,
  renderOtpAuthQrSvg,
  type TotpAlgorithm,
  type TotpDigits,
  totpStepInfo,
} from "@nebutra/forge-runtime/totp-core";
import { CheckCircle, Eye, EyeOff, Key, RefreshClockwise, ShieldCheck } from "@nebutra/icons";
import { Button, CopyButton, Input } from "@nebutra/ui/primitives";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RunnerError, RunnerNote, RunnerPanel, RunnerSelect } from "@/components/runner-ui";

// Official RFC 6238 Appendix B SHA-1 test secret ("12345678901234567890" in Base32)
const RFC_6238_SAMPLE_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

const ALGORITHM_OPTIONS = [
  { value: "SHA1", label: "SHA-1 (RFC default)" },
  { value: "SHA256", label: "SHA-256" },
  { value: "SHA512", label: "SHA-512" },
] as const;

const DIGITS_OPTIONS = [
  { value: "6", label: "6" },
  { value: "8", label: "8" },
] as const;

const PERIOD_OPTIONS = [
  { value: "30", label: "30s" },
  { value: "60", label: "60s" },
  { value: "15", label: "15s" },
] as const;

const WINDOW_OPTIONS = [
  { value: "0", label: "±0" },
  { value: "1", label: "±1" },
  { value: "2", label: "±2" },
] as const;

type SecondaryTab = "verify" | "qr";

interface LiveOtpState {
  readonly code: string;
  readonly nextCode: string;
  readonly counter: number;
}

export function TotpRunner({ toolId: _toolId }: { toolId: string }) {
  const t = useTranslations("runners");

  const [rawInput, setRawInput] = useState("");
  const [revealSecret, setRevealSecret] = useState(true);
  const [algorithm, setAlgorithm] = useState<TotpAlgorithm>("SHA1");
  const [digits, setDigits] = useState<TotpDigits>(6);
  const [period, setPeriod] = useState<number>(30);
  const [issuer, setIssuer] = useState("");
  const [account, setAccount] = useState("");
  const [activeTab, setActiveTab] = useState<SecondaryTab>("verify");

  // Wall-clock millisecond ticker for smooth progress ring + exact rollover (initialized client-side for SSR parity)
  const [nowMs, setNowMs] = useState<number>(0);
  const [live, setLive] = useState<LiveOtpState | null>(null);
  const [computeError, setComputeError] = useState("");

  // Verify panel state
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyWindow, setVerifyWindow] = useState<number>(1);
  const [verifyResult, setVerifyResult] = useState<{ valid: boolean; delta: number | null } | null>(
    null,
  );

  // Setup QR panel state (100% browser-local SVG data URL)
  const [qrDataUrl, setQrDataUrl] = useState("");

  // Parse raw input (either raw Base32 secret or full otpauth://totp/... URI)
  const parsed = useMemo(() => {
    if (!rawInput.trim()) return { empty: true as const };
    try {
      return { empty: false as const, ok: true as const, data: parseOtpAuthInput(rawInput) };
    } catch (err) {
      return {
        empty: false as const,
        ok: false as const,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }, [rawInput]);

  // When user pastes an otpauth:// URI, auto-sync its declared parameters into controls
  const handleInputChange = useCallback((nextRaw: string) => {
    setNowMs(Date.now());
    setRawInput(nextRaw);
    if (/^otpauth:\/\//i.test(nextRaw.trim())) {
      try {
        const info = parseOtpAuthInput(nextRaw);
        if (info.algorithm) setAlgorithm(info.algorithm);
        if (info.digits) setDigits(info.digits);
        if (info.period) setPeriod(info.period);
        if (info.issuer) setIssuer(info.issuer);
        if (info.account) setAccount(info.account);
      } catch {
        // Validation error is surfaced cleanly by `parsed` below
      }
    }
  }, []);

  const handleGenerateSecret = useCallback(() => {
    const fresh = generateRandomBase32Secret(20);
    setNowMs(Date.now());
    setRawInput(fresh);
    setAlgorithm("SHA1");
    setDigits(6);
    setPeriod(30);
    setRevealSecret(true);
    setVerifyCode("");
    setVerifyResult(null);
  }, []);

  const handleLoadRfcSample = useCallback(() => {
    setNowMs(Date.now());
    setRawInput(RFC_6238_SAMPLE_SECRET);
    setAlgorithm("SHA1");
    setDigits(6);
    setPeriod(30);
    setIssuer("RFC 6238");
    setAccount("test@example.com");
    setRevealSecret(true);
  }, []);

  const handleClear = useCallback(() => {
    setRawInput("");
    setIssuer("");
    setAccount("");
    setLive(null);
    setComputeError("");
    setVerifyCode("");
    setVerifyResult(null);
    setQrDataUrl("");
  }, []);

  // Tick every 250ms while a valid secret is active
  const validSecret = !parsed.empty && parsed.ok ? parsed.data.secret : null;
  useEffect(() => {
    if (!validSecret) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(timer);
  }, [validSecret]);

  const hasClock = nowMs > 0;
  const nowSec = Math.floor(nowMs / 1000);
  const currentStep = useMemo(() => totpStepInfo(nowSec, period), [nowSec, period]);

  // Recompute TOTP via browser Web Crypto whenever secret, params, or time-step counter changes
  useEffect(() => {
    if (!validSecret || !hasClock) {
      setLive(null);
      setComputeError("");
      return;
    }
    let cancelled = false;
    void computeTotpWebCrypto({
      secret: validSecret,
      algorithm,
      digits,
      period,
      timestampSec: currentStep.validFrom,
    })
      .then((res) => {
        if (cancelled) return;
        setComputeError("");
        setLive({
          code: res.code,
          nextCode: res.nextCode,
          counter: res.counter,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setLive(null);
        setComputeError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [validSecret, hasClock, algorithm, digits, period, currentStep.validFrom]);

  // Verify candidate OTP code locally across [-window, +window] steps
  useEffect(() => {
    const cleanCandidate = verifyCode.replace(/\s+/g, "");
    if (!validSecret || !cleanCandidate) {
      setVerifyResult(null);
      return;
    }
    let cancelled = false;
    const runVerify = async () => {
      for (let delta = -verifyWindow; delta <= verifyWindow; delta++) {
        const targetCounter = currentStep.counter + delta;
        if (targetCounter < 0) continue;
        const stepRes = await computeTotpWebCrypto({
          secret: validSecret,
          algorithm,
          digits,
          period,
          timestampSec: targetCounter * period,
        });
        if (cancelled) return;
        if (stepRes.code === cleanCandidate) {
          setVerifyResult({ valid: true, delta });
          return;
        }
      }
      if (!cancelled) setVerifyResult({ valid: false, delta: null });
    };
    void runVerify();
    return () => {
      cancelled = true;
    };
  }, [validSecret, verifyCode, verifyWindow, currentStep.counter, algorithm, digits, period]);

  // Build standard otpauth://totp/ URI + render local SVG QR code whenever secret/metadata changes
  const otpauthUri = useMemo(() => {
    if (!validSecret) return "";
    try {
      return buildOtpAuthUri({
        secret: validSecret,
        ...(issuer.trim() ? { issuer: issuer.trim() } : {}),
        ...(account.trim() ? { account: account.trim() } : {}),
        algorithm,
        digits,
        period,
      });
    } catch {
      return "";
    }
  }, [validSecret, issuer, account, algorithm, digits, period]);

  useEffect(() => {
    if (!otpauthUri || activeTab !== "qr") return;
    let cancelled = false;
    void renderOtpAuthQrSvg(otpauthUri)
      .then((svg) => {
        if (cancelled) return;
        setQrDataUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [otpauthUri, activeTab]);

  // Smooth fractional remaining time for circular progress ring
  const exactRemaining = Math.max(0, currentStep.validUntil - nowMs / 1000);
  const progress = Math.min(1, Math.max(0, exactRemaining / period));
  const isExpiring = currentStep.remainingSeconds <= 5;
  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - progress);

  const errorMessage = !parsed.empty && !parsed.ok ? parsed.error : computeError;
  const parsedKind = !parsed.empty && parsed.ok ? parsed.data.kind : null;

  return (
    <div className="space-y-5">
      {/* Secret / otpauth:// input */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="totp-secret" className="text-sm font-medium text-neutral-12">
            {t("totp.secretLabel")}
          </label>
          <span className="inline-flex items-center gap-1.5 text-xs text-neutral-10">
            <ShieldCheck className="h-3.5 w-3.5 text-success-strong" aria-hidden />
            {t("totp.localBadge")}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <Input
              id="totp-secret"
              type={revealSecret ? "text" : "password"}
              value={rawInput}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder={t("totp.secretPlaceholder")}
              autoComplete="off"
              spellCheck={false}
              className="font-mono text-sm"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setRevealSecret((v) => !v)}
            aria-label={revealSecret ? t("totp.hideSecret") : t("totp.showSecret")}
            title={revealSecret ? t("totp.hideSecret") : t("totp.showSecret")}
          >
            {revealSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleGenerateSecret}>
            <RefreshClockwise className="h-3.5 w-3.5" aria-hidden />
            {t("totp.generateSecret")}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={handleLoadRfcSample}>
            {t("totp.loadSample")}
          </Button>
          {rawInput ? (
            <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
              {t("common.clear")}
            </Button>
          ) : null}
          {parsedKind === "otpauth" ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-xs text-success-strong">
              <CheckCircle className="h-3 w-3" aria-hidden />
              {t("totp.uriParsed")}
            </span>
          ) : null}
        </div>
      </div>

      {/* Parameters toolbar (DS listbox controls, no native select) */}
      <div className="grid gap-3 sm:grid-cols-3">
        <RunnerSelect
          id="totp-algorithm"
          label={t("totp.algorithm")}
          value={algorithm}
          onChange={(v) => setAlgorithm(v as TotpAlgorithm)}
          options={ALGORITHM_OPTIONS}
          className="w-full"
        />
        <RunnerSelect
          id="totp-digits"
          label={t("totp.digits")}
          value={String(digits)}
          onChange={(v) => setDigits(Number(v) === 8 ? 8 : 6)}
          options={DIGITS_OPTIONS}
          className="w-full"
        />
        <RunnerSelect
          id="totp-period"
          label={t("totp.period")}
          value={String(period)}
          onChange={(v) => setPeriod(Number(v) || 30)}
          options={PERIOD_OPTIONS}
          className="w-full"
        />
      </div>

      <RunnerError>{errorMessage}</RunnerError>

      {/* Live 2FA Code Stage */}
      {live && validSecret ? (
        <div className="rounded-[var(--radius-xl)] border border-neutral-6 bg-neutral-2/50 p-5 md:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-10">
                <span>{t("totp.currentCode")}</span>
                {issuer || account ? (
                  <>
                    <span aria-hidden>·</span>
                    <span className="font-medium text-neutral-12">
                      {[issuer, account].filter(Boolean).join(" / ")}
                    </span>
                  </>
                ) : null}
              </div>
              <p
                data-testid="totp-live-code"
                className="select-all font-mono text-4xl font-semibold tracking-widest text-neutral-12 tabular-nums sm:text-5xl"
              >
                {formatOtpDisplay(live.code)}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-neutral-10 tabular-nums">
                <span>
                  {t("totp.nextCode")}:{" "}
                  <strong className="font-mono font-medium text-neutral-11">
                    {formatOtpDisplay(live.nextCode)}
                  </strong>
                </span>
                <CopyButton
                  variant="ghost"
                  size="sm"
                  value={live.nextCode}
                  label={t("totp.copyNext")}
                  copiedLabel={t("common.copied")}
                  successMessage={t("common.copied")}
                  showToast={false}
                />
              </div>
            </div>

            <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-3">
              {/* Circular countdown ring */}
              <div
                className="flex items-center gap-2.5"
                role="timer"
                aria-label={t("totp.remainingAria", { seconds: currentStep.remainingSeconds })}
              >
                <div className="relative flex h-11 w-11 items-center justify-center">
                  <svg
                    className="h-11 w-11 -rotate-90"
                    viewBox="0 0 44 44"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <title>
                      {t("totp.remainingAria", { seconds: currentStep.remainingSeconds })}
                    </title>
                    <circle
                      cx="22"
                      cy="22"
                      r={ringRadius}
                      fill="none"
                      strokeWidth="3"
                      className="stroke-neutral-5"
                    />
                    <circle
                      cx="22"
                      cy="22"
                      r={ringRadius}
                      fill="none"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                      className={
                        isExpiring
                          ? "stroke-warning-strong transition-[stroke-dashoffset] duration-200 ease-linear"
                          : "stroke-primary transition-[stroke-dashoffset] duration-200 ease-linear"
                      }
                    />
                  </svg>
                  <span
                    className={`absolute font-mono text-xs font-semibold tabular-nums ${
                      isExpiring ? "text-warning-strong" : "text-neutral-12"
                    }`}
                  >
                    {currentStep.remainingSeconds}s
                  </span>
                </div>
                <span className="text-xs text-neutral-10 sm:hidden">
                  {t("totp.remainingLabel", { seconds: currentStep.remainingSeconds, period })}
                </span>
              </div>

              <CopyButton
                variant="ink"
                size="default"
                value={live.code}
                label={t("totp.copyCode")}
                copiedLabel={t("common.copied")}
                successMessage={t("common.copied")}
                showToast={false}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-6 pt-3 font-mono text-xs text-neutral-10 tabular-nums">
            <span>
              {algorithm} · {digits} digits · {period}s · T={live.counter}
            </span>
            <span>{t("totp.privacyFooter")}</span>
          </div>
        </div>
      ) : parsed.empty ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-xl)] border border-dashed border-neutral-6 bg-neutral-2/30 px-6 py-10 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-lg)] border border-neutral-6 bg-neutral-1 text-neutral-11">
            <Key className="h-5 w-5" aria-hidden />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-neutral-12">{t("totp.emptyTitle")}</p>
            <p className="max-w-md text-xs text-neutral-10">{t("totp.emptyDescription")}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Button type="button" variant="ink" size="sm" onClick={handleGenerateSecret}>
              <RefreshClockwise className="h-3.5 w-3.5" aria-hidden />
              {t("totp.generateSecret")}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleLoadRfcSample}>
              {t("totp.loadSample")}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Secondary Panels: Verify Code / Setup QR & otpauth:// URI */}
      {validSecret ? (
        <div className="space-y-3">
          <div
            role="tablist"
            aria-label={t("totp.toolsTablistAria")}
            className="inline-flex rounded-[var(--radius-lg)] border border-neutral-6 bg-neutral-2/60 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "verify"}
              onClick={() => setActiveTab("verify")}
              className={`rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === "verify"
                  ? "bg-neutral-1 text-neutral-12 shadow-xs"
                  : "text-neutral-10 hover:text-neutral-12"
              }`}
            >
              {t("totp.tabVerify")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "qr"}
              onClick={() => setActiveTab("qr")}
              className={`rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === "qr"
                  ? "bg-neutral-1 text-neutral-12 shadow-xs"
                  : "text-neutral-10 hover:text-neutral-12"
              }`}
            >
              {t("totp.tabQr")}
            </button>
          </div>

          {activeTab === "verify" ? (
            <RunnerPanel title={t("totp.verifyTitle")} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
                <div className="space-y-1.5">
                  <label htmlFor="totp-verify-code" className="text-xs font-medium text-neutral-11">
                    {t("totp.verifyCodeLabel")}
                  </label>
                  <Input
                    id="totp-verify-code"
                    inputMode="numeric"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder={digits === 8 ? "1234 5678" : "123 456"}
                    className="font-mono tabular-nums"
                    autoComplete="one-time-code"
                  />
                </div>
                <RunnerSelect
                  id="totp-verify-window"
                  label={t("totp.verifyWindow")}
                  value={String(verifyWindow)}
                  onChange={(v) => setVerifyWindow(Number(v) || 0)}
                  options={WINDOW_OPTIONS}
                  className="w-full"
                />
              </div>

              {verifyResult ? (
                <div
                  role="status"
                  className={`flex items-center justify-between gap-2 rounded-[var(--radius-md)] border px-3 py-2 text-xs font-medium ${
                    verifyResult.valid
                      ? "border-success/35 bg-success/10 text-success-strong"
                      : "border-destructive/35 bg-destructive/10 text-destructive-strong"
                  }`}
                >
                  <span>
                    {verifyResult.valid
                      ? verifyResult.delta === 0
                        ? t("totp.verifyValidCurrent")
                        : t("totp.verifyValidSkew", {
                            delta:
                              (verifyResult.delta ?? 0) > 0
                                ? `+${verifyResult.delta}`
                                : String(verifyResult.delta),
                          })
                      : t("totp.verifyInvalid")}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-neutral-10">{t("totp.verifyHint")}</p>
              )}
            </RunnerPanel>
          ) : (
            <RunnerPanel title={t("totp.qrTitle")} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="totp-issuer" className="text-xs font-medium text-neutral-11">
                    {t("totp.issuerLabel")}
                  </label>
                  <Input
                    id="totp-issuer"
                    value={issuer}
                    onChange={(e) => setIssuer(e.target.value)}
                    placeholder={t("totp.issuerPlaceholder")}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="totp-account" className="text-xs font-medium text-neutral-11">
                    {t("totp.accountLabel")}
                  </label>
                  <Input
                    id="totp-account"
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                    placeholder={t("totp.accountPlaceholder")}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {qrDataUrl ? (
                  <div className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt={t("totp.qrAlt")}
                      width={176}
                      height={176}
                      className="h-44 w-44 rounded-[var(--radius-lg)] border border-neutral-6"
                    />
                  </div>
                ) : null}

                <div className="min-w-0 flex-1 space-y-3">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-neutral-11">{t("totp.secretGrouped")}</p>
                    <p className="break-all rounded-[var(--radius-md)] border border-neutral-6 bg-neutral-2/50 px-3 py-2 font-mono text-xs text-neutral-12">
                      {formatBase32Groups(validSecret)}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-neutral-11">{t("totp.otpauthLabel")}</p>
                    <p className="break-all rounded-[var(--radius-md)] border border-neutral-6 bg-neutral-2/50 px-3 py-2 font-mono text-xs text-neutral-11">
                      {otpauthUri}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <CopyButton
                      variant="outline"
                      size="sm"
                      value={otpauthUri}
                      label={t("totp.copyUri")}
                      copiedLabel={t("common.copied")}
                      successMessage={t("common.copied")}
                      showToast={false}
                    />
                    <CopyButton
                      variant="ghost"
                      size="sm"
                      value={validSecret}
                      label={t("totp.copySecret")}
                      copiedLabel={t("common.copied")}
                      successMessage={t("common.copied")}
                      showToast={false}
                    />
                  </div>
                </div>
              </div>
            </RunnerPanel>
          )}
        </div>
      ) : null}

      <RunnerNote>{t("totp.note")}</RunnerNote>
    </div>
  );
}
