import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "../button";
import { EmptyState } from "../empty-state";

/**
 * React 19's Children.toArray keys what it returns, but it also marks every unkeyed element it took
 * out of an array as failed validation, so the renderer still warns. The legacy action / link pair
 * must not travel through an array at all.
 *
 * React reports a missing key once per component for the life of the module, so every variant is
 * rendered under one spy: the first offender is the one that would be seen.
 */
function keyWarnings(spy: ReturnType<typeof vi.spyOn>) {
  return spy.mock.calls.filter((call) =>
    call.some((part) => typeof part === "string" && part.includes('unique "key" prop')),
  );
}

describe("EmptyState action slots", () => {
  afterEach(() => vi.restoreAllMocks());

  it("renders action slots in every form without a missing-key warning", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const simple = render(<EmptyState title="No projects" action={<Button>New project</Button>} />);
    expect(screen.getByRole("button", { name: "New project" })).toBeInTheDocument();
    simple.unmount();

    const both = render(
      <EmptyState
        title="No projects"
        action={<Button>New project</Button>}
        secondaryAction={<Button variant="ghost">Import</Button>}
      />,
    );
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "New project",
      "Import",
    ]);
    both.unmount();

    render(
      <EmptyState.Root
        title="Nothing here"
        action={<Button>Create</Button>}
        link={<a href="/docs">Read the docs</a>}
      />,
    );
    expect(screen.getByRole("link", { name: "Read the docs" })).toBeInTheDocument();
    expect(keyWarnings(spy)).toEqual([]);
  });

  it("keeps children ahead of the legacy slots", () => {
    render(
      <EmptyState.Root title="Nothing here" action={<Button>Legacy</Button>}>
        <Button>Preferred</Button>
      </EmptyState.Root>,
    );
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Preferred",
    ]);
  });

  it("renders no action row when neither slot is set", () => {
    const { container } = render(<EmptyState title="No projects" />);
    expect(container.querySelector(".flex-wrap")).toBeNull();
  });
});
