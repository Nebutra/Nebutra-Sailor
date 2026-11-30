// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  createContext,
  createElement,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
  useContext,
} from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emitBrowserEvent } from "@/lib/analytics/emit";
import { LicenseWizard } from "./LicenseWizard";

vi.mock("@/lib/analytics/emit", () => ({
  emitBrowserEvent: vi.fn(),
}));

// The real English catalog, so the test reads the copy a visitor reads.
vi.mock("next-intl", async () => {
  const en = (await import("../../../../../messages/en.json")).default as {
    licenseWizard: Record<string, unknown>;
  };
  return {
    useTranslations: () => (key: string, values?: Record<string, string | number>) => {
      const message = key
        .split(".")
        .reduce<unknown>(
          (node, part) => (node as Record<string, unknown> | undefined)?.[part],
          en.licenseWizard,
        );
      if (typeof message !== "string") return key;
      return message.replace(/\{(\w+)\}/g, (_, name: string) => String(values?.[name] ?? ""));
    },
  };
});

vi.mock("@nebutra/icons", () => {
  const Icon = (props: { className?: string }) => <svg aria-hidden="true" {...props} />;
  return {
    Warning: Icon,
    CheckCircle: Icon,
    ChevronLeft: Icon,
    ChevronRight: Icon,
  };
});

vi.mock("@nebutra/ui/components", () => ({
  AnimateIn: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@nebutra/ui/primitives", () => {
  const RadioCtx = createContext<{
    name?: string | undefined;
    value?: string | undefined;
    onValueChange?: ((value: string) => void) | undefined;
  }>({});

  return {
    Checkbox: ({
      children,
      checked,
      onCheckedChange,
      id,
      value,
    }: {
      children?: ReactNode;
      checked?: boolean;
      onCheckedChange?: (checked: boolean) => void;
      id?: string;
      value?: string;
    }) =>
      createElement(
        "label",
        { htmlFor: id },
        createElement("input", {
          id,
          type: "checkbox",
          value,
          checked,
          onChange: (event: { currentTarget: HTMLInputElement }) =>
            onCheckedChange?.(event.currentTarget.checked),
        }),
        children,
      ),
    RadioGroup: ({
      children,
      label,
      name,
      value,
      onValueChange,
    }: {
      children: ReactNode;
      label?: ReactNode;
      name?: string;
      value?: string;
      onValueChange?: (value: string) => void;
    }) =>
      createElement(
        "fieldset",
        null,
        label ? createElement("legend", null, label) : null,
        createElement(RadioCtx.Provider, { value: { name, value, onValueChange } }, children),
      ),
    RadioGroupItem: ({ children, value }: { children?: ReactNode; value: string }) => {
      const ctx = useContext(RadioCtx);
      return createElement(
        "label",
        null,
        createElement("input", {
          type: "radio",
          name: ctx.name,
          value,
          checked: ctx.value === value,
          onChange: () => ctx.onValueChange?.(value),
        }),
        children,
      );
    },
    Input: (props: InputHTMLAttributes<HTMLInputElement>) => createElement("input", props),
    Textarea: (props: TextareaHTMLAttributes<HTMLTextAreaElement>) =>
      createElement("textarea", props),
    Select: ({
      children,
      value,
      onValueChange,
    }: {
      children: ReactNode;
      value: string;
      onValueChange: (value: string) => void;
    }) =>
      createElement(
        "select",
        {
          value,
          onChange: (event: { currentTarget: HTMLSelectElement }) =>
            onValueChange(event.currentTarget.value),
        },
        children,
      ),
    SelectTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
    SelectValue: ({ placeholder }: { placeholder: string }) =>
      createElement("option", { value: "" }, placeholder),
    SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
    SelectItem: ({ children, value }: { children: ReactNode; value: string }) =>
      createElement("option", { value }, children),
  };
});

describe("LicenseWizard", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.mocked(emitBrowserEvent).mockClear();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    cleanup();
  });

  it("redirects Team support (STARTUP) to checkout and records checkout.started", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        requireCheckout: true,
        url: "https://checkout.stripe.test/cs_startup",
        sessionId: "cs_startup",
      }),
    });
    const redirectToCheckout = vi.fn();

    render(<LicenseWizard redirectToCheckout={redirectToCheckout} />);

    fireEvent.click(screen.getByText("Developer (at a company)"));
    fireEvent.click(screen.getByLabelText("2-5 people"));
    fireEvent.click(screen.getByRole("button", { name: /next/i }));

    fireEvent.click(screen.getByText("SaaS Product"));
    fireEvent.click(screen.getByRole("button", { name: /next/i }));

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "github" } });
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    await waitFor(() => {
      expect(redirectToCheckout).toHaveBeenCalledWith("https://checkout.stripe.test/cs_startup");
    });

    expect(
      screen.getByRole("progressbar", { name: /plan wizard progress/i }).getAttribute("value"),
    ).toBe("3");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/license",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"tier":"STARTUP"'),
      }),
    );
    expect(emitBrowserEvent).toHaveBeenCalledWith(
      "license.wizard",
      expect.objectContaining({
        referral_source: "github",
        step: "submitted",
        team_size: "2-5",
        tier: "STARTUP",
      }),
    );
    expect(emitBrowserEvent).toHaveBeenCalledWith(
      "checkout",
      expect.objectContaining({
        action: "started",
        checkout_session_id: "cs_startup",
        payment_method: "stripe",
        referral_source: "github",
        team_size: "2-5",
        tier: "STARTUP",
      }),
    );
    expect(screen.queryByText(/invalid response/i)).toBeNull();
  });
});
