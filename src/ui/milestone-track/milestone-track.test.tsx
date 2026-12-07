// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MilestoneTrack,
  MilestoneTrackSkeleton,
  layoutMarkers,
  layoutMilestones,
} from "./index.js";

afterEach(cleanup);

const MILESTONES = [
  { id: "m1", value: 6, label: "Exe runs" },
  { id: "m2", value: 12, label: "First frame" },
  { id: "m3", value: 18, label: "Main menu" },
  { id: "m4", value: 24, label: "In the world" },
  { id: "m5", value: 30, label: "Playable" },
  { id: "m6", value: 100, label: "Complete" },
];

describe("MilestoneTrack", () => {
  it("exposes progressbar semantics and marks reached vs upcoming milestones", () => {
    const { container } = render(
      <MilestoneTrack
        aria-label="Overall progress"
        value={64.9}
        milestones={MILESTONES}
        ranges={[
          {
            id: "perf",
            from: 30,
            to: 100,
            label: "Frame rate · Graphical fidelity · Memory use",
          },
        ]}
      />,
    );

    const bar = screen.getByRole("progressbar", { name: "Overall progress" });
    expect(bar).toHaveAttribute("aria-valuenow", "64.9");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(bar).toHaveAttribute("aria-valuetext", "64.9%");

    const reached = container.querySelectorAll(".fa-milestone-item[data-reached]");
    expect(reached).toHaveLength(5);
    expect(
      screen.getByText("Frame rate · Graphical fidelity · Memory use"),
    ).toBeInTheDocument();
  });

  it("staggers closely clustered milestones across two rows", () => {
    const placed = layoutMilestones(MILESTONES, 64.9, 100);
    expect(placed.map((p) => p.row)).toEqual([0, 1, 0, 1, 0, 0]);
    expect(placed[5]?.align).toBe("end");
  });

  it("fans nearby markers apart while preserving each exact anchor", () => {
    const placed = layoutMarkers(
      [
        { id: "a", value: 62, label: "runner-up" },
        { id: "b", value: 64.9, label: "foxhound", highlighted: true },
      ],
      100,
    );
    expect(placed[0]?.anchorPct).toBe(62);
    expect(placed[1]?.anchorPct).toBe(64.9);
    expect((placed[1]?.pinPct ?? 0) - (placed[0]?.pinPct ?? 0)).toBeGreaterThanOrEqual(
      6.49,
    );
  });

  it("renders interactive marker triggers and leader callout", () => {
    const onSelect = vi.fn();
    render(
      <MilestoneTrack
        aria-label="Build progress"
        value={64.9}
        milestones={MILESTONES}
        markers={[
          { id: "a", value: 44, label: "kestrel", onSelect },
          { id: "b", value: 64.9, label: "foxhound", highlighted: true },
        ]}
      />,
    );

    expect(screen.getByText("foxhound")).toBeInTheDocument();
    const btn = screen.getByRole("button", { name: /kestrel/i });
    fireEvent.click(btn);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("renders skeleton placeholder without accessible progressbar", () => {
    const { container } = render(<MilestoneTrackSkeleton markers milestones={5} />);
    expect(container.querySelector("[data-skeleton]")).toBeInTheDocument();
    expect(container.querySelectorAll(".fa-milestone-skel-label")).toHaveLength(5);
  });
});
