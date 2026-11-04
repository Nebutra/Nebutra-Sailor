import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type * as React from "react";
import { describe, expect, it } from "vitest";
import { splitButtonTokens } from "../../tokens/components/split-button";
import { SplitButton, type SplitButtonMenuContentProps } from "../split-button";

/**
 * The menu renders in a portal, outside the root div that carries the `--split-button-*`
 * variables. Unless the panel carries them too, every `SplitButton.MenuItem` resolves its gap,
 * padding and radius to nothing and the panel loses its min-width.
 */
async function openMenu(menuProps?: SplitButtonMenuContentProps) {
  const user = userEvent.setup();
  const { container } = render(
    <SplitButton
      menuButtonLabel="More deploy options"
      menuItems={<SplitButton.MenuItem description="Build without promoting" title="Preview" />}
      {...(menuProps ? { menuProps } : {})}
    >
      Deploy
    </SplitButton>,
  );
  await user.click(screen.getByRole("button", { name: "More deploy options" }));
  const menu = await screen.findByRole("menu");
  return { root: container.firstElementChild as HTMLElement, menu };
}

const ITEM_VARS = {
  "--split-button-menu-min-width": `${splitButtonTokens.menu.minWidth}px`,
  "--split-button-item-gap": `${splitButtonTokens.item.gap}px`,
  "--split-button-item-padding-x": `${splitButtonTokens.item.paddingX}px`,
  "--split-button-item-padding-y": `${splitButtonTokens.item.paddingY}px`,
  "--split-button-item-description-gap": `${splitButtonTokens.item.descriptionGap}px`,
  "--split-button-item-radius": `${splitButtonTokens.item.radius}px`,
  "--split-button-item-icon-size": `${splitButtonTokens.item.iconSize}px`,
};

describe("SplitButton menu", () => {
  it("renders outside the root, so the root's variables do not reach it", async () => {
    const { root, menu } = await openMenu();
    expect(root.contains(menu)).toBe(false);
    expect(root.style.getPropertyValue("--split-button-item-gap")).toBe(
      ITEM_VARS["--split-button-item-gap"],
    );
  });

  it("carries the menu and item variables on the portalled panel", async () => {
    const { menu } = await openMenu();
    for (const [name, value] of Object.entries(ITEM_VARS)) {
      expect(menu.style.getPropertyValue(name), name).toBe(value);
    }
  });

  it("keeps the panel width and the caller's style, which wins over a variable", async () => {
    const { menu } = await openMenu({
      width: 320,
      style: { maxHeight: "50vh", "--split-button-item-gap": "4px" } as React.CSSProperties,
    });
    expect(menu.style.width).toBe("320px");
    expect(menu.style.maxHeight).toBe("50vh");
    expect(menu.style.getPropertyValue("--split-button-item-gap")).toBe("4px");
    expect(menu.style.getPropertyValue("--split-button-item-radius")).toBe(
      ITEM_VARS["--split-button-item-radius"],
    );
  });
});
