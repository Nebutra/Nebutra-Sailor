"use client";

import { SignIn, Trash } from "@nebutra/icons";
import { type Preset, parsePreset } from "@nebutra/tokens/preset";
import {
  Button,
  ButtonLink,
  Input,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useTranslations } from "next-intl";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { createAppSignInUrl } from "@/lib/app-url";
import { presetArgument } from "./studio-output";

/**
 * Looks the person saved to their account (gateway /api/v1/studio/presets).
 * Only they save, here; their agent reads the list with `nebutra studio list`
 * and `nebutra studio pull --latest` — no link to copy back.
 * Signed out, it links directly to sign-in with returnUrl so sync is one click away.
 */

interface SavedPreset {
  id: string;
  name: string;
  code: string;
  source: string;
  updatedAt: string;
}

type State =
  | { kind: "loading" }
  | { kind: "signed-out" }
  | { kind: "error" }
  | { kind: "ready"; presets: SavedPreset[] };

const API = () => (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
const ENDPOINT = () => `${API()}/api/v1/studio/presets`;

export function YourPresets({
  preset,
  onOpen,
}: {
  preset: Preset;
  onOpen: (preset: Preset) => void;
}) {
  const t = useTranslations("sailorStudio");
  const [state, setState] = useState<State>({ kind: "loading" });
  const [composing, setComposing] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [signInLink, setSignInLink] = useState(() => createAppSignInUrl());

  const currentCode = presetArgument(preset);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("proposed");
    url.searchParams.delete("from");
    if (preset.base === "factory" && Object.keys(preset).length === 1) {
      url.searchParams.delete("preset");
    } else {
      url.searchParams.set("preset", currentCode);
    }
    setSignInLink(createAppSignInUrl(url.toString()));
  }, [preset, currentCode]);

  const load = useCallback(async () => {
    try {
      const res = await fetch(ENDPOINT(), { credentials: "include" });
      if (res.status === 401) return setState({ kind: "signed-out" });
      if (!res.ok) return setState({ kind: "error" });
      const body = (await res.json()) as { presets: SavedPreset[] };
      setState({ kind: "ready", presets: body.presets });
    } catch {
      setState({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    void load();
    // An agent may save while the page is open: look again when it regains focus.
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  const formatAgo = (iso: string): string => {
    const minutes = Math.round((Date.now() - Date.parse(iso)) / 60_000);
    if (minutes < 1) return t("presets.time.justNow");
    if (minutes < 60) return t("presets.time.minutes", { count: minutes });
    const hours = Math.round(minutes / 60);
    if (hours < 48) return t("presets.time.hours", { count: hours });
    return t("presets.time.days", { count: Math.round(hours / 24) });
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setActionError(null);
    const trimmed = nameDraft.trim();
    try {
      const res = await fetch(ENDPOINT(), {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          code: currentCode,
          ...(trimmed ? { name: trimmed } : {}),
        }),
      });
      if (!res.ok) {
        setActionError(t("presets.saveError"));
        return;
      }
      const body = (await res.json()) as { preset?: SavedPreset };
      if (body.preset) {
        const created = body.preset;
        setState((prev) =>
          prev.kind === "ready"
            ? {
                kind: "ready",
                presets: [created, ...prev.presets.filter((p) => p.id !== created.id)],
              }
            : prev,
        );
      } else {
        await load();
      }
      setNameDraft("");
      setComposing(false);
    } catch {
      setActionError(t("presets.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setActionError(null);
    try {
      const res = await fetch(`${ENDPOINT()}/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        setActionError(t("presets.deleteError"));
        return;
      }
      setState((prev) =>
        prev.kind === "ready"
          ? { kind: "ready", presets: prev.presets.filter((p) => p.id !== id) }
          : prev,
      );
    } catch {
      setActionError(t("presets.deleteError"));
    } finally {
      setDeletingId(null);
    }
  };

  if (state.kind === "loading" || state.kind === "error") return null;

  if (state.kind === "signed-out") {
    return (
      <div className="flex flex-col gap-2.5 rounded-[var(--radius-md)] border border-border border-dashed bg-background/50 px-3 py-2.5">
        <p className="text-2xs text-muted-foreground leading-relaxed">
          {t("presets.signedOutBody")}{" "}
          <code className="font-mono text-foreground">nebutra studio pull --latest</code>.
        </p>
        <div>
          <ButtonLink
            href={signInLink}
            variant="secondary"
            size="tiny"
            prefix={<SignIn className="size-3.5" />}
            className="shrink-0 whitespace-nowrap"
          >
            {t("presets.signIn")}
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <section className="grid min-w-0 gap-2" aria-label={t("aria.yourPresets")}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <h3 className="min-w-0 truncate text-foreground text-xs">{t("presets.heading")}</h3>
        {!composing ? (
          <Button
            type="button"
            variant="ghost"
            size="tiny"
            onClick={() => {
              setActionError(null);
              setComposing(true);
            }}
            className="-mr-2 shrink-0 whitespace-nowrap"
          >
            {t("presets.saveLook")}
          </Button>
        ) : null}
      </div>

      {composing ? (
        <form
          onSubmit={handleSave}
          className="grid gap-2 rounded-[var(--radius-md)] border border-border bg-background/70 p-2"
        >
          <Input
            aria-label={t("presets.nameLabel")}
            placeholder={t("presets.namePlaceholder")}
            size="sm"
            maxLength={80}
            autoFocus
            value={nameDraft}
            onValueChange={setNameDraft}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setComposing(false);
                setNameDraft("");
                setActionError(null);
              }
            }}
          />
          <div className="flex items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="tiny"
              disabled={saving}
              onClick={() => {
                setComposing(false);
                setNameDraft("");
                setActionError(null);
              }}
              className="shrink-0 whitespace-nowrap"
            >
              {t("presets.cancel")}
            </Button>
            <Button
              type="submit"
              variant="default"
              size="tiny"
              disabled={saving}
              className="min-w-14 shrink-0 whitespace-nowrap"
            >
              {saving ? t("presets.saving") : t("presets.save")}
            </Button>
          </div>
        </form>
      ) : null}

      {actionError ? (
        <p role="alert" className="text-2xs text-destructive-strong">
          {actionError}
        </p>
      ) : null}

      {state.presets.length === 0 ? (
        <p className="text-2xs text-muted-foreground">{t("presets.empty")}</p>
      ) : (
        <ul className="grid gap-1">
          {state.presets.slice(0, 6).map((p) => {
            const active = p.code === currentCode;
            return (
              <li
                key={p.id}
                className={cn(
                  "flex min-w-0 items-center gap-1 rounded-[var(--radius-md)] transition-colors hover:bg-muted/60",
                  active && "bg-muted/70 ring-1 ring-border/80 ring-inset",
                )}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="tiny"
                  aria-current={active ? "true" : undefined}
                  className="h-auto min-w-0 flex-1 justify-between gap-2 px-2 py-1.5 text-left font-normal hover:bg-transparent"
                  onClick={() => {
                    try {
                      onOpen(parsePreset(p.code));
                    } catch {
                      // A code from a newer Studio than this page: leave the look as it is.
                    }
                  }}
                >
                  <span className="min-w-0 truncate text-foreground text-xs">{p.name}</span>
                  <span className="shrink-0 text-2xs text-muted-foreground tabular-nums">
                    {formatAgo(p.updatedAt)}
                  </span>
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="tiny"
                      shape="square"
                      disabled={deletingId === p.id}
                      aria-label={t("aria.deletePreset", { name: p.name })}
                      onClick={() => void handleDelete(p.id)}
                      className="relative mr-0.5 size-6 shrink-0 p-0 text-muted-foreground after:absolute after:-inset-1.5 hover:text-destructive-strong"
                    >
                      <Trash className="size-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="left">{t("presets.delete")}</TooltipContent>
                </Tooltip>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
