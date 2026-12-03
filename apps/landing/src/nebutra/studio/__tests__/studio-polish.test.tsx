// @vitest-environment jsdom
import * as matchers from "@testing-library/jest-dom/matchers";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import enMessages from "../../../../messages/en.json";
import nextConfig from "../../../../next.config";

expect.extend(matchers);

function resolveMessage(tree: Record<string, unknown>, path: string): string {
  const value = path.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object" && part in acc) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, tree);
  return typeof value === "string" ? value : path;
}

vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => {
    const root =
      namespace === "sailorStudio"
        ? (enMessages.sailorStudio as unknown as Record<string, unknown>)
        : {};
    return (key: string, values?: Record<string, string | number>) => {
      let msg = resolveMessage(root, key);
      if (values) {
        if (typeof values.count === "number" && msg.includes("plural")) {
          const match = /one \{([^}]+)\} other \{([^}]+)\}/.exec(msg);
          if (match) {
            const branch = values.count === 1 ? (match[1] ?? "") : (match[2] ?? "");
            msg = branch.replace(/#/g, String(values.count));
          }
        }
        for (const [k, v] of Object.entries(values)) {
          msg = msg.replaceAll(`{${k}}`, String(v));
        }
      }
      return msg;
    };
  },
}));

vi.mock("next/dynamic", () => ({
  default: () => () => null,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/en/sailor/studio",
}));

vi.mock("@/components/cookie-consent-banner", () => ({
  CONSENT_SLOT_ID: "studio-consent-slot",
}));

vi.mock("@nebutra/icons", () => {
  const Icon = (props: React.SVGProps<SVGSVGElement>) => <svg aria-hidden="true" {...props} />;
  return new Proxy(
    {},
    {
      has: () => true,
      get: (_target, name) => (name === "then" ? undefined : Icon),
    },
  );
});

vi.mock("@/lib/preset-cookie", () => ({
  writePresetCookie: vi.fn(),
}));

import { writePresetCookie } from "@/lib/preset-cookie";
import { YourPresets } from "../studio-account";
import { normalizeHexInput, StudioKnobs } from "../studio-knobs";
import {
  buildShareUrl,
  defaultModeForBase,
  resolveModeForPreset,
  StudioWorkbench,
} from "../studio-workbench";

function renderWithIntl(ui: React.ReactElement) {
  return render(ui);
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("Studio production config (CSP & gateway rewrite)", () => {
  it("allows api.nebutra.com in connect-src and preserves /api prefix in fallback rewrite", async () => {
    const headers = await nextConfig.headers?.();
    const globalHeaders = headers?.find((entry) => entry.source === "/(.*)")?.headers ?? [];
    const csp = globalHeaders.find((h) => h.key === "Content-Security-Policy")?.value ?? "";

    expect(csp).toContain("https://api.nebutra.com");

    const rewrites = await nextConfig.rewrites?.();
    expect(rewrites).toBeDefined();
    if (!Array.isArray(rewrites) && rewrites) {
      const apiFallback = rewrites.fallback?.find((r) => r.source === "/api/:path*");
      expect(apiFallback?.destination).toMatch(/\/api\/:path\*$/);
    }
  });
});

describe("Studio helpers", () => {
  it("normalizes 3- and 6-digit hex inputs with or without #", () => {
    expect(normalizeHexInput("#2E65EE")).toBe("#2e65ee");
    expect(normalizeHexInput("2e65ee")).toBe("#2e65ee");
    expect(normalizeHexInput("  #abc  ")).toBe("#aabbcc");
    expect(normalizeHexInput("f0a")).toBe("#ff00aa");
    expect(normalizeHexInput("#2e65")).toBeNull();
    expect(normalizeHexInput("#zzzzzz")).toBeNull();
    expect(normalizeHexInput("")).toBeNull();
  });

  it("strips internal review params from copied share URLs", () => {
    expect(
      buildShareUrl("https://nebutra.com/en/sailor/studio?preset=linear&proposed=1&from=cli", {
        base: "linear",
      }),
    ).toBe("https://nebutra.com/en/sailor/studio?preset=linear");

    expect(
      buildShareUrl("https://nebutra.com/en/sailor/studio?preset=linear&proposed=1&from=agent", {
        base: "factory",
      }),
    ).toBe("https://nebutra.com/en/sailor/studio");
  });

  it("respects each design language's darkDefault and explicit mode override", () => {
    expect(defaultModeForBase("cosmos")).toBe("light");
    expect(defaultModeForBase("notion")).toBe("light");
    expect(defaultModeForBase("stripe")).toBe("light");
    expect(defaultModeForBase("vercel")).toBe("light");
    expect(defaultModeForBase("linear")).toBe("dark");
    expect(defaultModeForBase("raycast")).toBe("dark");
    expect(defaultModeForBase("factory")).toBe("dark");

    expect(resolveModeForPreset({ base: "cosmos" })).toBe("light");
    expect(resolveModeForPreset({ base: "cosmos", mode: "dark" })).toBe("dark");
    expect(resolveModeForPreset({ base: "linear", mode: "light" })).toBe("light");
  });
});

describe("StudioKnobs exact hex input and Reset all", () => {
  afterEach(() => {
    cleanup();
  });

  it("allows free typing, Backspace, 3-digit hex, paste without #, and blur normalization", () => {
    const onChange = vi.fn();
    const { rerender } = renderWithIntl(
      <StudioKnobs preset={{ base: "linear", brandColor: "#2e65ee" }} onChange={onChange} />,
    );

    // Open "More" collapsible
    fireEvent.click(screen.getByRole("button", { name: /More — type, exact color/i }));
    const hexInput = screen.getByLabelText("Accent color hex") as HTMLInputElement;
    expect(hexInput.value).toBe("#2e65ee");

    // Backspace partial edit should stay in draft without snapping back
    fireEvent.change(hexInput, { target: { value: "#2e65e" } });
    expect(hexInput.value).toBe("#2e65e");
    expect(onChange).not.toHaveBeenCalled();

    // Typing 3-digit hex live-applies expanded 6-digit hex while keeping user's draft
    fireEvent.change(hexInput, { target: { value: "#abc" } });
    expect(hexInput.value).toBe("#abc");
    expect(onChange).toHaveBeenLastCalledWith({ base: "linear", brandColor: "#aabbcc" });

    rerender(
      <StudioKnobs preset={{ base: "linear", brandColor: "#aabbcc" }} onChange={onChange} />,
    );
    expect(hexInput.value).toBe("#abc");

    // Continuing to type reaches 6 digits cleanly
    fireEvent.change(hexInput, { target: { value: "#abcdef" } });
    expect(onChange).toHaveBeenLastCalledWith({ base: "linear", brandColor: "#abcdef" });

    // Pasting without leading # applies immediately and normalizes on blur
    fireEvent.change(hexInput, { target: { value: "16A34A" } });
    expect(onChange).toHaveBeenLastCalledWith({ base: "linear", brandColor: "#16a34a" });
    rerender(
      <StudioKnobs preset={{ base: "linear", brandColor: "#16a34a" }} onChange={onChange} />,
    );
    fireEvent.blur(hexInput);
    expect(hexInput.value).toBe("#16a34a");

    // Invalid partial draft resets to current color on blur
    fireEvent.change(hexInput, { target: { value: "#12" } });
    expect(hexInput.value).toBe("#12");
    fireEvent.blur(hexInput);
    expect(hexInput.value).toBe("#16a34a");
  });

  it("shows Reset all when knobs are customized and calls onResetAll", () => {
    const onResetAll = vi.fn();
    renderWithIntl(
      <StudioKnobs
        preset={{ base: "linear", brandColor: "#2e65ee", radius: "lg" }}
        onChange={vi.fn()}
        onResetAll={onResetAll}
      />,
    );

    const resetAllBtn = screen.getByRole("button", { name: "Reset all" });
    fireEvent.click(resetAllBtn);
    expect(onResetAll).toHaveBeenCalledTimes(1);
  });
});

describe("YourPresets sign-in, naming, and deleting", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders a real Sign-in link with returnUrl when signed out (401)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "Unauthorized" }, 401)));

    renderWithIntl(<YourPresets preset={{ base: "linear" }} onOpen={vi.fn()} />);

    const link = await screen.findByRole("link", { name: "Sign in" });
    expect(link.getAttribute("href")).toContain("/sign-in?returnUrl=");
  });

  it("supports saving a named preset and deleting a saved preset", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          presets: [
            {
              id: "p_1",
              name: "Old look",
              code: "linear",
              source: "web",
              updatedAt: new Date().toISOString(),
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            preset: {
              id: "p_2",
              name: "Midnight Stripe",
              code: "stripe",
              source: "web",
              updatedAt: new Date().toISOString(),
            },
          },
          201,
        ),
      )
      .mockResolvedValueOnce(jsonResponse({ deleted: true }, 200));

    vi.stubGlobal("fetch", fetchMock);

    renderWithIntl(<YourPresets preset={{ base: "stripe" }} onOpen={vi.fn()} />);

    expect(await screen.findByText("Old look")).toBeInTheDocument();

    // Open inline name form and save a named preset
    fireEvent.click(screen.getByRole("button", { name: "Save this look" }));
    const nameInput = screen.getByLabelText("Preset name");
    fireEvent.change(nameInput, { target: { value: "Midnight Stripe" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Midnight Stripe")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      expect.stringMatching(/\/api\/v1\/studio\/presets$/),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ code: "stripe", name: "Midnight Stripe" }),
      }),
    );

    // Delete the older preset
    fireEvent.click(screen.getByRole("button", { name: "Delete Old look" }));
    await waitFor(() => {
      expect(screen.queryByText("Old look")).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      expect.stringMatching(/\/api\/v1\/studio\/presets\/p_1$/),
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});

describe("StudioWorkbench persistence debouncing", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "Unauthorized" }, 401)));
    window.history.replaceState(null, "", "/en/sailor/studio");
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("debounces history.replaceState and cookie writes during rapid preset changes", async () => {
    const replaceSpy = vi.spyOn(window.history, "replaceState");
    const cookieSpy = vi.mocked(writePresetCookie);
    cookieSpy.mockClear();

    renderWithIntl(<StudioWorkbench />);

    // Flush initial mount effects
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    replaceSpy.mockClear();
    cookieSpy.mockClear();

    // Rapidly click multiple base languages within 100ms
    fireEvent.click(screen.getByRole("button", { name: /Cosmos/i }));
    fireEvent.click(screen.getByRole("button", { name: /Linear/i }));
    fireEvent.click(screen.getByRole("button", { name: /Stripe/i }));

    // Immediately after rapid changes: zero synchronous replaceState / cookie writes
    expect(replaceSpy).not.toHaveBeenCalled();
    expect(cookieSpy).not.toHaveBeenCalled();

    // After 250ms debounce settles: exactly one replaceState and one cookie write
    await act(async () => {
      vi.advanceTimersByTime(260);
    });
    expect(replaceSpy).toHaveBeenCalledTimes(1);
    expect(cookieSpy).toHaveBeenCalledTimes(1);
    expect(cookieSpy).toHaveBeenLastCalledWith("stripe");
  });
});
