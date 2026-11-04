import { ConfigProvider } from "@nebutra/ui/config";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type * as React from "react";
import { describe, expect, it } from "vitest";
import { RadioGroupCard, RadioGroupCardItem } from "../../primitives/radio-group-card";
import { Slider } from "../../primitives/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../primitives/tabs";
import { ToggleGroup, ToggleGroupItem } from "../../primitives/toggle-group";

/**
 * `direction` on the provider, and no `dir` attribute anywhere: the provider alone has to mirror
 * the arrow keys. The existing *-rtl tests cover the `dir` attribute on its own.
 */
function Rtl({ children }: { children: React.ReactNode }) {
  return <ConfigProvider direction="rtl">{children}</ConfigProvider>;
}

function TabsFixture() {
  return (
    <Tabs defaultValue="a">
      <TabsList aria-label="Files">
        <TabsTrigger value="a">a.txt</TabsTrigger>
        <TabsTrigger value="b">b.txt</TabsTrigger>
        <TabsTrigger value="c">c.txt</TabsTrigger>
      </TabsList>
      <TabsContent value="a">A</TabsContent>
      <TabsContent value="b">B</TabsContent>
      <TabsContent value="c">C</TabsContent>
    </Tabs>
  );
}

function tabs() {
  const [a, b, c] = screen.getAllByRole("tab");
  if (!a || !b || !c) throw new Error("expected three tabs");
  return { a, b, c };
}

describe("ConfigProvider direction mirrors arrow keys", () => {
  it("Tabs: ArrowLeft moves to the next tab", async () => {
    const user = userEvent.setup();
    render(
      <Rtl>
        <TabsFixture />
      </Rtl>,
    );
    const { a, b } = tabs();
    a.focus();
    await user.keyboard("{ArrowLeft}");
    expect(b).toHaveFocus();
  });

  it("Tabs: a dir attribute nearer than the provider still wins", async () => {
    const user = userEvent.setup();
    render(
      <Rtl>
        <div dir="ltr">
          <TabsFixture />
        </div>
      </Rtl>,
    );
    const { a, b } = tabs();
    a.focus();
    await user.keyboard("{ArrowRight}");
    expect(b).toHaveFocus();
  });

  it("ToggleGroup: ArrowLeft selects the next item, ArrowRight the previous", () => {
    render(
      <Rtl>
        <ToggleGroup aria-label="Align" defaultValue="b" type="single">
          <ToggleGroupItem value="a">A</ToggleGroupItem>
          <ToggleGroupItem value="b">B</ToggleGroupItem>
          <ToggleGroupItem value="c">C</ToggleGroupItem>
        </ToggleGroup>
      </Rtl>,
    );
    const middle = screen.getByRole("radio", { name: "B" });
    middle.focus();
    fireEvent.keyDown(middle, { key: "ArrowLeft" });
    expect(screen.getByRole("radio", { checked: true }).textContent).toBe("C");
    fireEvent.keyDown(screen.getByRole("radio", { name: "C" }), { key: "ArrowRight" });
    expect(screen.getByRole("radio", { checked: true }).textContent).toBe("B");
  });

  it("RadioGroupCard (Base UI): ArrowLeft moves to the next card", async () => {
    const user = userEvent.setup();
    render(
      <Rtl>
        <RadioGroupCard aria-label="Plan" defaultValue="free">
          <RadioGroupCardItem value="free">Free</RadioGroupCardItem>
          <RadioGroupCardItem value="pro">Pro</RadioGroupCardItem>
          <RadioGroupCardItem value="team">Team</RadioGroupCardItem>
        </RadioGroupCard>
      </Rtl>,
    );
    screen.getByRole("radio", { name: "Free" }).focus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "Pro" })).toHaveFocus();
  });

  it("RadioGroupCard without a provider keeps ArrowRight as next", async () => {
    const user = userEvent.setup();
    render(
      <RadioGroupCard aria-label="Plan" defaultValue="free">
        <RadioGroupCardItem value="free">Free</RadioGroupCardItem>
        <RadioGroupCardItem value="pro">Pro</RadioGroupCardItem>
      </RadioGroupCard>,
    );
    screen.getByRole("radio", { name: "Free" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Pro" })).toHaveFocus();
  });

  it("Slider: the native range takes dir=rtl, which mirrors its keys and fill in the browser", () => {
    render(
      <Rtl>
        <Slider aria-label="Volume" defaultValue={30} />
      </Rtl>,
    );
    expect(screen.getByRole("slider")).toHaveAttribute("dir", "rtl");
  });

  it("Slider: no dir attribute without a provider, so existing output is unchanged", () => {
    render(<Slider aria-label="Volume" defaultValue={30} />);
    expect(screen.getByRole("slider")).not.toHaveAttribute("dir");
  });

  it("Slider: an explicit dir prop wins over the provider", () => {
    render(
      <Rtl>
        <Slider aria-label="Volume" defaultValue={30} dir="ltr" />
      </Rtl>,
    );
    expect(screen.getByRole("slider")).toHaveAttribute("dir", "ltr");
  });
});
