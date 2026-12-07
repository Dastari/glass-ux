// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DetailTile, DetailTileSkeleton } from "./index.js";

afterEach(cleanup);

describe("DetailTile layout", () => {
  it("defaults to label-first without data-layout attribute", () => {
    const { container } = render(<DetailTile label="Testers" value="946" numeric />);
    expect(container.querySelector(".fa-detail-tile")?.hasAttribute("data-layout")).toBe(false);
  });

  it("supports value-first layout on DetailTile and DetailTileSkeleton", () => {
    const { container } = render(
      <DetailTile layout="value-first" label="Furthest milestone" value="Playable" />,
    );
    const tile = container.querySelector(".fa-detail-tile");
    expect(tile?.getAttribute("data-layout")).toBe("value-first");
    expect(container.querySelector("dt")?.textContent).toBe("Furthest milestone");
    expect(container.querySelector("dd")?.textContent).toBe("Playable");

    const skel = render(<DetailTileSkeleton layout="value-first" icon={false} />);
    expect(skel.container.querySelector(".fa-detail-tile")?.getAttribute("data-layout")).toBe(
      "value-first",
    );
  });
});
