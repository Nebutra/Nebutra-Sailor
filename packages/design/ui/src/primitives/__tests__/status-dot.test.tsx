import { ConfigProvider, formatLabel, zhCN } from "@nebutra/ui/config";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { type DeploymentState, StatusDot } from "../status-dot";

/**
 * Every state's word and sentence come from the `statusDot` labels, so the dot speaks the
 * provider's language. English is spelled out here, not read from the pack, so a changed
 * default fails this file instead of passing silently.
 */
const ENGLISH: Record<DeploymentState, { label: string; title: string }> = {
  QUEUED: { label: "Queued", title: "This deployment is queued." },
  BUILDING: { label: "Building", title: "This deployment is building." },
  READY: { label: "Ready", title: "This deployment is ready." },
  ERROR: { label: "Error", title: "This deployment had an error." },
  CANCELED: { label: "Canceled", title: "This deployment was canceled." },
  DELETED: { label: "Deleted", title: "This deployment was deleted." },
};

const STATES = Object.keys(ENGLISH) as DeploymentState[];
const zh = zhCN.labels.statusDot;

function chinese(state: DeploymentState, subject: string = zh.subject) {
  const key = state.toLowerCase() as Lowercase<DeploymentState>;
  return { label: zh[key], title: formatLabel(zh[`${key}Title`], { subject }) };
}

describe("StatusDot labels", () => {
  it.each(STATES)("%s keeps its English word and sentence without a provider", (state) => {
    render(<StatusDot label state={state} />);
    const dot = screen.getByLabelText(ENGLISH[state].title);
    expect(dot).toHaveAttribute("title", ENGLISH[state].title);
    expect(dot).toHaveTextContent(ENGLISH[state].label);
  });

  it.each(STATES)("%s follows the zh-CN pack under ConfigProvider", (state) => {
    const expected = chinese(state);
    expect(expected.title).not.toBe(ENGLISH[state].title);
    render(
      <ConfigProvider locale={zhCN}>
        <StatusDot label state={state} />
      </ConfigProvider>,
    );
    const dot = screen.getByLabelText(expected.title);
    expect(dot).toHaveAttribute("title", expected.title);
    expect(dot).toHaveTextContent(expected.label);
  });

  it("puts titlePrefix into the pack's sentence in place of the default subject", () => {
    render(
      <ConfigProvider locale={zhCN}>
        <StatusDot state="READY" titlePrefix="acme-analytics" />
      </ConfigProvider>,
    );
    expect(screen.getByLabelText(chinese("READY", "acme-analytics").title)).toBeInTheDocument();
  });

  it("keeps the English sentence shape for titlePrefix", () => {
    render(<StatusDot state="ERROR" titlePrefix="Production" />);
    expect(screen.getByLabelText("Production had an error.")).toBeInTheDocument();
  });

  it("lets its own labels prop beat the pack, key by key", () => {
    render(
      <ConfigProvider locale={zhCN}>
        <StatusDot label labels={{ ready: "Live", subject: "Site" }} state="READY" />
      </ConfigProvider>,
    );
    const dot = screen.getByLabelText(formatLabel(zh.readyTitle, { subject: "Site" }));
    expect(dot).toHaveTextContent("Live");
  });

  it("hides a decorative dot from assistive technology and keeps the translated title", () => {
    const { container } = render(
      <ConfigProvider locale={zhCN}>
        <StatusDot decorative state="BUILDING" />
      </ConfigProvider>,
    );
    const dot = container.firstElementChild as HTMLElement;
    expect(dot).toHaveAttribute("aria-hidden", "true");
    expect(dot).not.toHaveAttribute("aria-label");
    expect(dot).toHaveAttribute("title", chinese("BUILDING").title);
  });
});
