// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { FreshnessChip } from "./index.js";

const NOW = "2026-03-12T10:00:00Z";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(NOW) });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("FreshnessChip", () => {
  it("renders status dot, localized default prefix and live relative time", () => {
    const { container } = render(
      <FreshnessChip at={Date.parse("2026-03-12T08:00:00Z")} />,
    );
    const chip = container.querySelector(".fa-freshness-chip");
    expect(chip).toHaveAttribute("data-status", "online");
    expect(chip).toHaveAttribute("data-size", "sm");
    expect(chip?.querySelector(".fa-status-dot")).toBeTruthy();
    expect(chip?.textContent).toContain("Updated");
    expect(chip?.textContent).toContain("2 h ago");
  });

  it("supports custom label, live status and md pill size", () => {
    const { container } = render(
      <FreshnessChip
        at={Date.parse("2026-03-12T09:59:30Z")}
        label="Synced"
        status="live"
        size="md"
      />,
    );
    const chip = container.querySelector(".fa-freshness-chip");
    expect(chip).toHaveAttribute("data-status", "live");
    expect(chip).toHaveAttribute("data-size", "md");
    expect(chip?.textContent).toContain("Synced");
  });
});
