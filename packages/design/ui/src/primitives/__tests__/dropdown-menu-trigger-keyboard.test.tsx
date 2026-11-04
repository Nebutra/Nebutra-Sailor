import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../dropdown-menu";

/**
 * APG menu button: Enter, Space and ArrowDown each open the menu, and a click toggles it.
 * Base UI's trigger already opens on the click a native button fires for Enter and Space, so
 * an `asChild` trigger that also opened on keydown opened twice: Enter opened the menu, then its
 * click closed it again (Space escaped only because focus had left the trigger by keyup).
 */

const triggers: Array<[string, React.ReactElement | null]> = [
  ["no asChild", null],
  [
    "asChild with a native <button>",
    <button key="native" type="button">
      Language
    </button>,
  ],
  ["asChild with the Button primitive", <Button key="button">Language</Button>],
];

function renderMenu(child: React.ReactElement | null) {
  const onOpenChange = vi.fn();
  render(
    <DropdownMenu onOpenChange={onOpenChange}>
      {child ? (
        <DropdownMenuTrigger asChild>{child}</DropdownMenuTrigger>
      ) : (
        <DropdownMenuTrigger>Language</DropdownMenuTrigger>
      )}
      <DropdownMenuContent>
        <DropdownMenuItem>English</DropdownMenuItem>
        <DropdownMenuItem>简体中文</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>,
  );
  const trigger = screen.getByRole("button", { name: "Language" });
  return { trigger, opens: () => onOpenChange.mock.calls.map(([open]) => open) };
}

/** Lets the frame-deferred open, the focus move and any trailing click run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe.each(triggers)("DropdownMenuTrigger, %s", (_name, child) => {
  it.each([
    ["Enter", "{Enter}"],
    ["Space", " "],
    ["ArrowDown", "{ArrowDown}"],
  ])("%s opens the menu exactly once and it stays open", async (_key, keys) => {
    const user = userEvent.setup();
    const { trigger, opens } = renderMenu(child);
    trigger.focus();
    await user.keyboard(keys);
    await screen.findByRole("menu");
    await settle();
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(opens()).toEqual([true]);
  });

  it("a click opens the menu and a second click closes it", async () => {
    const user = userEvent.setup();
    const { trigger, opens } = renderMenu(child);
    await user.click(trigger);
    await screen.findByRole("menu");
    await settle();
    expect(opens()).toEqual([true]);

    await user.click(trigger);
    await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
    await settle();
    expect(opens()).toEqual([true, false]);
  });
});

it("an asChild trigger still runs the child's own handlers", async () => {
  const user = userEvent.setup();
  const onKeyDown = vi.fn();
  const onMouseDown = vi.fn();
  const { trigger } = renderMenu(
    <button onKeyDown={onKeyDown} onMouseDown={onMouseDown} type="button">
      Language
    </button>,
  );
  await user.click(trigger);
  await screen.findByRole("menu");
  expect(onMouseDown).toHaveBeenCalledTimes(1);

  await user.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
  trigger.focus();
  await user.keyboard("{Enter}");
  await screen.findByRole("menu");
  expect(onKeyDown).toHaveBeenCalled();
});
