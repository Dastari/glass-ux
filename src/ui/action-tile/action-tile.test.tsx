// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionTile, ActionTileSkeleton } from "./index.js";

afterEach(cleanup);

describe("ActionTile", () => {
  it("renders a button with label, value, badge and trailing arrow cue", () => {
    const onClick = vi.fn();
    render(
      <ActionTile
        label="Starter plan"
        value="$29/mo"
        badge="-24%"
        tone="accent"
        numeric
        onClick={onClick}
      />,
    );

    const btn = screen.getByRole("button", { name: /Starter plan/i });
    expect(btn).toHaveAttribute("data-tone", "accent");
    expect(btn.textContent).toContain("$29/mo");
    expect(btn.textContent).toContain("-24%");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders a link when href is given and respects disabled", () => {
    const onClick = vi.fn();
    render(
      <ActionTile
        label="Release notes"
        value="v0.19.28"
        href="/releases/0.19.28"
        onClick={onClick}
      />,
    );
    const link = screen.getByRole("link", { name: /Release notes/i });
    expect(link).toHaveAttribute("href", "/releases/0.19.28");

    render(
      <ActionTile
        label="Locked"
        value="Unavailable"
        href="/locked"
        disabled
        onClick={onClick}
      />,
    );
    const disabledEl = screen.getByText("Locked").closest(".fa-action-tile")!;
    expect(disabledEl).toHaveAttribute("aria-disabled", "true");
    expect(disabledEl).not.toHaveAttribute("href");
  });

  it("renders skeleton placeholder", () => {
    const { container } = render(<ActionTileSkeleton badge detail />);
    expect(container.querySelector("[data-skeleton]")).toBeInTheDocument();
  });
});
