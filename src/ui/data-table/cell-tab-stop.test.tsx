// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Button } from "../button/index.js";
import { CopyButton } from "../copy-button/index.js";
import { Link } from "../link/index.js";
import { TooltipProvider } from "../tooltip/index.js";
import { TextCell } from "./cells/index.js";
import { createDataTableColumns } from "./columns.js";
import { DataTable } from "./data-table.js";
import { useRowTabIndex } from "./row-tab-index.js";

/* #43: a control in a cell takes its row's tab stop. */

vi.mock("../../lib/use-element-size.js", () => ({
  useElementSize: () => ({ width: 1200, height: 500 }),
}));
beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.classList.contains("fa-dt-scroll") ? 600 : this.classList.contains("fa-dt-probe") ? 40 : 0;
  });
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.classList.contains("fa-dt-scroll") ? 600 : 0;
  });
});
afterEach(cleanup);
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

interface Device {
  id: string;
  name: string;
  serial: string;
}
const DEVICES: Device[] = [
  { id: "d1", name: "Cedar", serial: "8CC0481GWV" },
  { id: "d2", name: "Birch", serial: "5CG2207QKD" },
];

function OwnControl() {
  const tabIndex = useRowTabIndex();
  return <span role="button" tabIndex={tabIndex} aria-label="Own control" />;
}

const col = createDataTableColumns<Device>();
const columns = col.columns([
  col.accessor("name", { header: "Name", cell: ({ getValue }) => <Link href="#device">{getValue()}</Link> }),
  col.accessor("serial", {
    header: "Serial number",
    cell: ({ getValue }) => (
      <span>
        <TextCell identifier copy={{ label: "Copy serial number" }}>
          {getValue()}
        </TextCell>
        <OwnControl />
      </span>
    ),
  }),
]);

function renderTable() {
  return render(
    <TooltipProvider>
      <DataTable<Device> id="tab-stop" label="Devices" rows={DEVICES} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.name} height="auto" selectable={false} />
    </TooltipProvider>,
  );
}

const rowOf = (name: string) => screen.getAllByRole("row").find((row) => row.textContent?.includes(name))!;

describe("Cell content and the row's tab stop", () => {
  it("puts the active row's cell controls in the Tab order and the others' out of it", () => {
    renderTable();
    const first = within(rowOf("Cedar"));
    const second = within(rowOf("Birch"));
    expect(rowOf("Cedar")).toHaveAttribute("tabindex", "0");
    expect(first.getByRole("button", { name: "Copy serial number" })).toHaveAttribute("tabindex", "0");
    expect(first.getByRole("link", { name: "Cedar" })).toHaveAttribute("tabindex", "0");
    expect(first.getByRole("button", { name: "Own control" })).toHaveAttribute("tabindex", "0");
    expect(second.getByRole("button", { name: "Copy serial number" })).toHaveAttribute("tabindex", "-1");
    expect(second.getByRole("link", { name: "Birch" })).toHaveAttribute("tabindex", "-1");
    expect(second.getByRole("button", { name: "Own control" })).toHaveAttribute("tabindex", "-1");
  });

  it("moves with the active row, and a focused cell control makes its row active", () => {
    renderTable();
    act(() => rowOf("Cedar").focus());
    fireEvent.keyDown(rowOf("Cedar"), { key: "ArrowDown" });
    expect(within(rowOf("Birch")).getByRole("button", { name: "Copy serial number" })).toHaveAttribute("tabindex", "0");
    expect(within(rowOf("Cedar")).getByRole("button", { name: "Copy serial number" })).toHaveAttribute("tabindex", "-1");
    // A click focuses the first row's copy button: that row becomes the tab stop.
    act(() => within(rowOf("Cedar")).getByRole("button", { name: "Copy serial number" }).focus());
    expect(rowOf("Cedar")).toHaveAttribute("tabindex", "0");
    expect(rowOf("Birch")).toHaveAttribute("tabindex", "-1");
  });

  it("leaves arrow keys inside a cell control to the control", () => {
    renderTable();
    const copy = within(rowOf("Cedar")).getByRole("button", { name: "Copy serial number" });
    act(() => copy.focus());
    fireEvent.keyDown(copy, { key: "ArrowDown" });
    expect(copy).toHaveFocus();
  });
});

describe("Outside a table", () => {
  it("keeps the controls' own tab order", () => {
    render(
      <TooltipProvider>
        <CopyButton value="x" label="Copy" />
        <Button tabIndex={-1}>Own</Button>
        <OwnControl />
      </TooltipProvider>,
    );
    expect(screen.getByRole("button", { name: "Copy" })).not.toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("button", { name: "Own" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("button", { name: "Own control" })).not.toHaveAttribute("tabindex");
  });
});

describe("TextCell copy", () => {
  it("copies the text, or the value given", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    render(
      <TooltipProvider>
        <TextCell copy>8CC0481GWV</TextCell>
        <TextCell copy={{ label: "Copy MAC address", value: "3C52A10F7E21" }}>3C:52:A1:0F:7E:21</TextCell>
      </TooltipProvider>,
    );
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy" })));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy MAC address" })));
    expect(writeText).toHaveBeenNthCalledWith(1, "8CC0481GWV");
    expect(writeText).toHaveBeenNthCalledWith(2, "3C52A10F7E21");
  });
});
