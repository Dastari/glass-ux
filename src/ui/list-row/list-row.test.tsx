// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineActions } from "../actions/index.js";
import { FactList } from "../fact-list/index.js";
import { SettingRow } from "../setting-row/index.js";
import { ListGroup, ListRow } from "./index.js";

afterEach(cleanup);

describe("ListGroup (#94)", () => {
  it("is a list named by its header and described by its footer, one item per row", () => {
    render(
      <ListGroup header="Documents" footer="Approved only.">
        <ListRow title="Drawing" onClick={() => {}} />
        <>
          {["A", "B"].map((name) => (
            <ListRow key={name} title={name} />
          ))}
          {false}
        </>
        <SettingRow label="Notify" />
        <FactList variant="rows" facts={[{ label: "Owner", value: "Mira" }]} />
      </ListGroup>,
    );
    const list = screen.getByRole("list", { name: "Documents" });
    expect(list).toHaveAccessibleDescription("Approved only.");
    expect(within(list).getAllByRole("listitem")).toHaveLength(5);
  });

  it("makes a row without an action static, only inside a group", () => {
    render(
      <>
        <ListGroup aria-label="Facts">
          <ListRow title="Static" />
          <ListRow title="Pressed" onClick={() => {}} />
          <ListRow title="Unavailable" disabled />
          <ListRow title="Forced" interactive />
        </ListGroup>
        <ListRow title="Alone" />
      </>,
    );
    expect(screen.queryByRole("button", { name: "Static" })).toBeNull();
    for (const name of ["Pressed", "Unavailable", "Forced", "Alone"]) screen.getByRole("button", { name });
  });

  it("keeps a host's link a link, with its handlers and a decorative chevron", () => {
    const own = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const added = vi.fn();
    render(<ListRow title="Drawing" meta="Revision B" disclosure onClick={added} render={<a href="/drawing" onClick={own} />} />);
    const link = screen.getByRole("link", { name: /Drawing\s*Revision B/ });
    expect(link).not.toHaveAttribute("role");
    expect(link).not.toHaveAttribute("type");
    expect(link.querySelector(".fa-list-row-disclosure")).toHaveAttribute("data-icon-dir", "mirror");
    fireEvent.click(link);
    expect(own).toHaveBeenCalledOnce();
    expect(added).toHaveBeenCalledOnce();
  });
});

describe("ListRow actions (#95)", () => {
  const set = defineActions<string>("note", [{ id: "archive", label: "Archive", group: "organise", run: () => {} }]);

  it("draws the menu beside the row's control, and renders on the server", async () => {
    const row = <ListRow title="Note" actions={{ set, target: "n", label: "Note" }} swipeActions={{ end: ["archive"] }} />;
    expect(renderToString(row)).toContain("Note");
    render(row);
    await act(async () => { await vi.dynamicImportSettled(); });
    const menu = await screen.findByRole("button", { name: "Actions for Note" });
    expect(screen.getByRole("button", { name: "Note" })).not.toContainElement(menu);
  });

  it("adds nothing around a row without actions", () => {
    const { container } = render(<ListRow title="Note" swipeActions={{ end: ["archive"] }} />);
    expect(container.firstElementChild?.tagName).toBe("BUTTON");
  });
});
