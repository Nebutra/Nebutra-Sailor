import { useDirection } from "@base-ui/react/direction-provider";
import {
  ConfigProvider,
  DEFAULT_UI_LABELS,
  enUS,
  UiLabelsProvider,
  useConfig,
  useLocale,
  useUiLabels,
  zhCN,
} from "@nebutra/ui/config";
import { render, screen } from "@testing-library/react";
import type * as React from "react";
import { describe, expect, it } from "vitest";

function Probe({ overrides }: { overrides?: { close?: string } }) {
  const config = useConfig();
  const locale = useLocale();
  const common = useUiLabels("common", overrides);
  const baseDirection = useDirection();
  return (
    <dl>
      <dd data-testid="code">{locale.code}</dd>
      <dd data-testid="date-code">{locale.dateLocale.code}</dd>
      <dd data-testid="direction">{config.direction}</dd>
      <dd data-testid="base-direction">{baseDirection}</dd>
      <dd data-testid="config-code">{config.locale.code}</dd>
      <dd data-testid="close">{common.close}</dd>
      <dd data-testid="more">{common.more}</dd>
    </dl>
  );
}

function read(id: string) {
  return screen.getByTestId(id).textContent;
}

function renderProbe(
  tree: (probe: React.ReactNode) => React.ReactNode,
  overrides?: { close?: string },
) {
  render(tree(<Probe overrides={overrides} />));
}

describe("ConfigProvider resolution", () => {
  it("resolves to English, left-to-right, with no provider", () => {
    renderProbe((probe) => probe);
    expect(read("code")).toBe("en-US");
    expect(read("date-code")).toBe("en-US");
    expect(read("direction")).toBe("ltr");
    expect(read("close")).toBe(DEFAULT_UI_LABELS.common.close);
  });

  it("applies a locale pack: labels, the BCP-47 code and the date locale", () => {
    renderProbe((probe) => <ConfigProvider locale={zhCN}>{probe}</ConfigProvider>);
    expect(read("code")).toBe("zh-CN");
    expect(read("config-code")).toBe("zh-CN");
    expect(read("date-code")).toBe("zh-CN");
    expect(read("close")).toBe("关闭");
    expect(read("more")).toBe("更多");
  });

  it("feeds direction to Base UI's DirectionProvider", () => {
    renderProbe((probe) => <ConfigProvider direction="rtl">{probe}</ConfigProvider>);
    expect(read("direction")).toBe("rtl");
    expect(read("base-direction")).toBe("rtl");
  });

  it("lets a partial labels catalog override single strings of the pack", () => {
    renderProbe((probe) => (
      <ConfigProvider locale={zhCN} labels={{ common: { close: "收起" } }}>
        {probe}
      </ConfigProvider>
    ));
    expect(read("close")).toBe("收起");
    expect(read("more")).toBe("更多");
  });

  it("lets a component's own prop win over everything, ignoring undefined", () => {
    renderProbe((probe) => <ConfigProvider locale={zhCN}>{probe}</ConfigProvider>, {
      close: "Shut",
    });
    expect(read("close")).toBe("Shut");
    expect(read("more")).toBe("更多");
  });

  it("ignores an undefined override and keeps the provider's string", () => {
    renderProbe((probe) => <ConfigProvider locale={zhCN}>{probe}</ConfigProvider>, {
      close: undefined,
    } as { close?: string });
    expect(read("close")).toBe("关闭");
  });
});

describe("ConfigProvider nesting", () => {
  it("an inner provider that sets only direction keeps the outer locale", () => {
    renderProbe((probe) => (
      <ConfigProvider locale={zhCN} direction="rtl">
        <ConfigProvider direction="ltr">{probe}</ConfigProvider>
      </ConfigProvider>
    ));
    expect(read("code")).toBe("zh-CN");
    expect(read("close")).toBe("关闭");
    expect(read("direction")).toBe("ltr");
    expect(read("base-direction")).toBe("ltr");
  });

  it("an inner provider that sets only locale keeps the outer direction", () => {
    renderProbe((probe) => (
      <ConfigProvider locale={zhCN} direction="rtl">
        <ConfigProvider locale={enUS}>{probe}</ConfigProvider>
      </ConfigProvider>
    ));
    expect(read("code")).toBe("en-US");
    expect(read("close")).toBe("Close");
    expect(read("direction")).toBe("rtl");
  });

  it("merges nested label catalogs key by key", () => {
    renderProbe((probe) => (
      <ConfigProvider labels={{ common: { close: "Shut" } }}>
        <ConfigProvider labels={{ common: { more: "Extra" } }}>{probe}</ConfigProvider>
      </ConfigProvider>
    ));
    expect(read("close")).toBe("Shut");
    expect(read("more")).toBe("Extra");
  });

  it("a new locale drops the outer catalog, which was written for the outer language", () => {
    renderProbe((probe) => (
      <ConfigProvider locale={zhCN} labels={{ common: { close: "收起" } }}>
        <ConfigProvider locale={enUS}>{probe}</ConfigProvider>
      </ConfigProvider>
    ));
    expect(read("close")).toBe("Close");
  });
});

describe("UiLabelsProvider (the catalog entry point)", () => {
  it("is a labels-only ConfigProvider", () => {
    renderProbe((probe) => (
      <ConfigProvider locale={zhCN} direction="rtl">
        <UiLabelsProvider labels={{ common: { close: "收起" } }}>{probe}</UiLabelsProvider>
      </ConfigProvider>
    ));
    expect(read("close")).toBe("收起");
    expect(read("more")).toBe("更多");
    expect(read("direction")).toBe("rtl");
  });

  it("inherits everything when its catalog is null", () => {
    renderProbe((probe) => (
      <ConfigProvider locale={zhCN}>
        <UiLabelsProvider labels={null}>{probe}</UiLabelsProvider>
      </ConfigProvider>
    ));
    expect(read("close")).toBe("关闭");
  });
});
