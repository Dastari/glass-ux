// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { createPortal } from "react-dom"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Scheduler, type SchedulerProps } from "./scheduler.js"
import type { SchedulerBlock, SchedulerCell, SchedulerEvent, SchedulerResource } from "./types.js"
import { defineActions } from "../../lib/actions/actions.js"

const NOW = Date.parse("2026-10-28T01:00:00Z") // Wednesday 28 October, 12:00 in Hobart
const RESOURCES: SchedulerResource[] = [
  { id: "ari", title: "Ari Moss", description: "Supervisor" },
  { id: "unassigned", title: "Unassigned", sticky: true },
  { id: "bea", title: "Bea Lund" },
]
const EVENTS: SchedulerEvent[] = [
  { id: "mow", title: "Mow fields", start: "2026-10-27", allDay: true, resourceId: "ari" },
  { id: "hedge", title: "Hedge line", start: "2026-10-30", end: "2026-11-03", allDay: true, resourceId: "bea" },
  { id: "edge", title: "Path edging", start: "2026-10-28", allDay: true, resourceId: "unassigned" },
  { id: "stray", title: "Nobody's", start: "2026-10-28", allDay: true, resourceId: "gone" },
]

afterEach(cleanup)

function timeline(props: Partial<SchedulerProps> = {}) {
  return render(<Scheduler events={EVENTS} resources={RESOURCES} layout="timeline" timeZone="Australia/Hobart" locale="en-AU" now={NOW} {...props} />)
}

const announcer = (container: HTMLElement) => container.querySelector(".fa-sch-announcer")!

describe("Scheduler timeline", () => {
  it("draws a row per resource, sticky ones first, and only events of known resources", () => {
    const { container } = timeline()
    const rows = [...container.querySelectorAll(".fa-sch-tl-row")].map((row) => row.getAttribute("aria-label"))
    expect(rows).toEqual(["Unassigned", "Ari Moss", "Bea Lund"])
    expect(within(screen.getByRole("group", { name: "Ari Moss" })).getByRole("button", { name: /^Mow fields, Tuesday,? 27 October, all day, Ari Moss$/ })).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Nobody's/ })).toBeNull()
    // Day, week and month; the week opens by default.
    expect(screen.getByRole("button", { name: "Week" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Next week" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Agenda" })).toBeNull()
  })

  it("moves an event to the next resource with the keyboard and reports it", async () => {
    const onEventChange = vi.fn()
    const { container } = timeline({ editable: true, onEventChange })
    fireEvent.keyDown(screen.getByRole("button", { name: /^Mow fields/ }), { key: "ArrowDown" })
    expect(onEventChange).toHaveBeenCalledTimes(1)
    expect(onEventChange.mock.calls[0]![0]).toMatchObject({ kind: "move", resourceId: "bea", input: "keyboard", days: { start: "2026-10-27", end: "2026-10-28" } })
    // Shown in its new row at once, named with it, and announced with the row.
    expect(within(screen.getByRole("group", { name: "Bea Lund" })).getByRole("button", { name: /^Mow fields, .*, Bea Lund$/ })).toBeTruthy()
    await waitFor(() => expect(announcer(container).textContent).toMatch(/^Mow fields moved to Bea Lund, Tuesday,? 27 October, all day$/))
  })

  it("steps over hidden days and changes either end", () => {
    const onEventChange = vi.fn()
    timeline({ editable: true, onEventChange, hiddenDays: [6, 7] })
    const hedge = screen.getByRole("button", { name: /^Hedge line/ })
    // Friday to Monday: Shift+Left pulls the end back over the hidden weekend to Friday.
    fireEvent.keyDown(hedge, { key: "ArrowLeft", shiftKey: true })
    expect(onEventChange.mock.calls[0]![0]).toMatchObject({ kind: "resize", edge: "end", days: { start: "2026-10-30", end: "2026-10-31" } })
    // Alt+Shift+Left moves the start back a day.
    fireEvent.keyDown(screen.getByRole("button", { name: /^Hedge line/ }), { key: "ArrowLeft", shiftKey: true, altKey: true })
    expect(onEventChange.mock.calls[1]![0]).toMatchObject({ kind: "resize", edge: "start", days: { start: "2026-10-29" } })
  })

  it("asks validateDrop about keyboard moves with the target and blocks, and announces a refusal", async () => {
    const onEventChange = vi.fn()
    const blocks: SchedulerBlock[] = [{ id: "leave", resourceId: "bea", start: "2026-10-27", title: "Annual leave" }]
    const validateDrop = vi.fn((_drag, resource: SchedulerResource, target: { blocks: SchedulerBlock[] }) => (target.blocks.length ? { status: "error" as const, reason: `${resource.title} is on leave` } : true))
    const { container } = timeline({ editable: true, onEventChange, blocks, validateDrop })
    fireEvent.keyDown(screen.getByRole("button", { name: /^Mow fields/ }), { key: "ArrowDown" })
    expect(onEventChange).not.toHaveBeenCalled()
    const target = validateDrop.mock.calls[0]![2] as { day: string; allDay: boolean; effect: string; input: string; blocks: SchedulerBlock[]; start: Date; end: Date }
    expect(target).toMatchObject({ day: "2026-10-27", allDay: true, effect: "move", input: "keyboard" })
    expect(target.blocks.map((block) => block.id)).toEqual(["leave"])
    await waitFor(() => expect(announcer(container).textContent).toBe("Mow fields cannot go there: Bea Lund is on leave"))
  })

  it("locks an event with the reason editable gives, and still opens it", () => {
    const onEventClick = vi.fn()
    const onEventChange = vi.fn()
    timeline({ editable: (event) => (event.id === "mow" ? "Sent to the crew" : true), onEventChange, onEventClick })
    const mow = screen.getByRole("button", { name: /^Mow fields/ })
    expect(mow.getAttribute("aria-description")).toBe("Sent to the crew")
    fireEvent.keyDown(mow, { key: "ArrowRight" })
    expect(onEventChange).not.toHaveBeenCalled()
    fireEvent.click(mow)
    expect(onEventClick).toHaveBeenCalledWith(expect.objectContaining({ id: "mow" }), expect.anything())
  })

  it("keeps the ends fixed when an event is not resizable", () => {
    const onEventChange = vi.fn()
    timeline({ editable: true, resizable: false, onEventChange })
    fireEvent.keyDown(screen.getByRole("button", { name: /^Hedge line/ }), { key: "ArrowRight", shiftKey: true })
    expect(onEventChange).not.toHaveBeenCalled()
    fireEvent.keyDown(screen.getByRole("button", { name: /^Hedge line/ }), { key: "ArrowRight" })
    expect(onEventChange).toHaveBeenCalledTimes(1)
  })

  it("renders custom event content beside the card's button, never inside it", () => {
    const send = vi.fn()
    const onEventClick = vi.fn()
    timeline({
      onEventClick,
      renderEvent: (event, info) => (
        <span>
          {event.title} · {info.time}
          <button type="button" onClick={() => send(event.id)}>
            Send {event.title}
          </button>
        </span>
      ),
    })
    const action = screen.getByRole("button", { name: "Send Mow fields" })
    expect(action.closest(".fa-sch-tl-hit")).toBeNull()
    expect(action.parentElement?.closest("button")).toBeNull()
    fireEvent.click(action)
    expect(send).toHaveBeenCalledWith("mow")
    expect(onEventClick).not.toHaveBeenCalled()
  })

  it("ignores pointer events from portals opened inside an event, such as a menu's items", () => {
    const onSlotSelect = vi.fn()
    const remove = vi.fn()
    const { container } = timeline({
      onSlotSelect,
      renderEvent: (event) => (
        <span>
          {event.title}
          {event.id === "mow"
            ? createPortal(
                <div role="menuitem" tabIndex={-1} onClick={remove}>
                  Delete
                </div>,
                document.body,
              )
            : null}
        </span>
      ),
    })
    const item = screen.getByRole("menuitem", { name: "Delete" })
    fireEvent.pointerDown(item, { button: 0, pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 10 })
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 10, clientY: 10 })
    fireEvent.click(item)
    expect(remove).toHaveBeenCalledTimes(1)
    expect(onSlotSelect).not.toHaveBeenCalled()
    expect(container.querySelector(".fa-sch-tl-selection[data-show]")).toBeNull()
    // The row itself still selects.
    const lanes = container.querySelector<HTMLElement>('[data-row-index="1"] .fa-sch-tl-lanes')!
    fireEvent.pointerDown(lanes, { button: 0, pointerId: 2, pointerType: "mouse", clientX: 10, clientY: 10 })
    fireEvent.pointerUp(window, { pointerId: 2, clientX: 10, clientY: 10 })
    expect(onSlotSelect).toHaveBeenCalledTimes(1)
  })

  it("chooses a row and days with the keyboard and selects them with the row's resource", () => {
    const onSlotSelect = vi.fn()
    const { container } = timeline({ onSlotSelect })
    const grid = screen.getByRole("group", { name: /^Days, 26/ })
    fireEvent.focus(grid)
    // Starts on today in the first row; down to Ari, then extend a day.
    fireEvent.keyDown(grid, { key: "ArrowDown" })
    fireEvent.keyDown(grid, { key: "ArrowRight", shiftKey: true })
    fireEvent.keyDown(grid, { key: "Enter" })
    expect(onSlotSelect).toHaveBeenCalledTimes(1)
    const [slot, details] = onSlotSelect.mock.calls[0]!
    expect(slot).toMatchObject({ allDay: true, resourceId: "ari", input: "keyboard", days: { start: "2026-10-28", end: "2026-10-30" } })
    expect(details.element).toBe(container.querySelector('[data-row-index="1"] .fa-sch-tl-selection'))
  })

  it("clears the slot highlight when the host asks or an event is added there (#54)", () => {
    const onSlotSelect = vi.fn()
    const { rerender } = timeline({ onSlotSelect })
    const select = () => {
      const grid = screen.getByRole("group", { name: /^Days, 26/ })
      fireEvent.focus(grid)
      fireEvent.keyDown(grid, { key: "Enter" })
      return onSlotSelect.mock.lastCall![1] as { element: HTMLElement; clearSelection: () => void }
    }
    const first = select()
    expect(first.element.hasAttribute("data-show")).toBe(true)
    act(() => first.clearSelection())
    expect(first.element.hasAttribute("data-show")).toBe(false)

    const second = select()
    expect(second.element.hasAttribute("data-show")).toBe(true)
    // A new render with the same events keeps it, for the popover anchored to it.
    rerender(<Scheduler events={[...EVENTS]} resources={RESOURCES} layout="timeline" timeZone="Australia/Hobart" locale="en-AU" now={NOW} onSlotSelect={onSlotSelect} />)
    expect(second.element.hasAttribute("data-show")).toBe(true)
    const created: SchedulerEvent = { id: "new", title: "Rake leaves", start: "2026-10-28", allDay: true, resourceId: "unassigned" }
    rerender(<Scheduler events={[...EVENTS, created]} resources={RESOURCES} layout="timeline" timeZone="Australia/Hobart" locale="en-AU" now={NOW} onSlotSelect={onSlotSelect} />)
    expect(second.element.hasAttribute("data-show")).toBe(false)
    expect(screen.getByRole("button", { name: /^Rake leaves/ })).toBeTruthy()
  })

  it("offers cell actions for a cell, a day heading and the keyboard cursor, but not on an event (#47)", async () => {
    const run = vi.fn()
    const cellActions = defineActions<SchedulerCell>("cell", [
      { id: "add", label: "Add task here", group: "manage", visible: (cells) => cells.every((cell) => cell.resourceId !== undefined), run: (cells) => run("add", cells[0]) },
      { id: "goto", label: "Go to day", group: "open", run: (cells) => run("goto", cells[0]) },
    ])
    const { container } = timeline({ cellActions, eventActions: defineActions<SchedulerEvent>("job", [{ id: "open", label: "Open job", group: "open", run: () => {} }]) })
    // Jsdom lays nothing out, so the pointer is over the first day column (Monday 26 October).
    const lanes = container.querySelector<HTMLElement>('[data-row-index="1"] .fa-sch-tl-lanes')!
    fireEvent.contextMenu(lanes, { clientX: 0, clientY: 1 })
    const menu = await screen.findByRole("menu", { name: /^Actions for Ari Moss, Monday,? 26 October$/ })
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Add task here" }))
    await waitFor(() => expect(run).toHaveBeenCalledWith("add", { resourceId: "ari", day: "2026-10-26" }))

    // A day heading: the day alone, so the resource's action is hidden.
    fireEvent.contextMenu(container.querySelector('.fa-sch-tl-day[data-day="2026-10-28"]')!, { clientX: 1, clientY: 1 })
    const heading = await screen.findByRole("menu", { name: /^Actions for Wednesday,? 28 October$/ })
    expect(within(heading).queryByRole("menuitem", { name: "Add task here" })).toBeNull()
    fireEvent.click(within(heading).getByRole("menuitem", { name: "Go to day" }))
    await waitFor(() => expect(run).toHaveBeenLastCalledWith("goto", { day: "2026-10-28" }))

    // An event keeps its own menu.
    fireEvent.contextMenu(screen.getByRole("button", { name: /^Mow fields/ }), { clientX: 1, clientY: 1 })
    expect(await screen.findByRole("menu", { name: "Actions for Mow fields" })).toBeTruthy()
    expect(screen.queryByRole("menuitem", { name: "Go to day" })).toBeNull()
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" })

    // Shift+F10 on the grid: the keyboard cursor's cell (today, in the first row).
    const grid = screen.getByRole("group", { name: /^Days, 26/ })
    fireEvent.focus(grid)
    fireEvent.keyDown(grid, { key: "F10", shiftKey: true })
    expect(await screen.findByRole("menu", { name: /^Actions for Unassigned, Wednesday,? 28 October$/ })).toBeTruthy()
  })

  it("keeps a strip under a row's events for the add affordance (#47)", () => {
    const { container } = timeline({ onSlotSelect: vi.fn(), slotAffordance: "strip" })
    const lanes = (row: number) => container.querySelector<HTMLElement>(`[data-row-index="${row}"] .fa-sch-tl-lanes`)!
    // Ari has an event; the strip is reserved. A row without events has no need of one.
    expect(lanes(1).hasAttribute("data-strip")).toBe(true)
    const { container: plain } = timeline({ onSlotSelect: vi.fn() })
    expect(plain.querySelector("[data-strip]")).toBeNull()
    // Default slotAffordance="corner": occupied rows mount a corner "+" trigger without reserving strip height.
    expect(plain.querySelector('[data-row-index="1"] .fa-sch-tl-add')).toBeTruthy()
  })

  it("lists each resource beside the chosen day's events under a day strip on phones (#49)", () => {
    const { container } = timeline({ compact: true, compactLayout: "resource-list" })
    expect(container.querySelector(".fa-scheduler")!.getAttribute("data-compact-layout")).toBe("resource-list")
    const strip = screen.getByRole("group", { name: "Days of the week" })
    // Today (Wednesday) is chosen; Tuesday's mowing is not shown until Tuesday is picked.
    expect(strip.querySelector('[aria-pressed="true"]')!.getAttribute("aria-description")).toMatch(/^Wednesday,? 28 October$/)
    expect(screen.getByRole("button", { name: /^Path edging/ })).toBeTruthy()
    expect(screen.queryByRole("button", { name: /^Mow fields/ })).toBeNull()
    fireEvent.click([...strip.querySelectorAll("button")].find((button) => /Tuesday,? 27 October/.test(button.getAttribute("aria-description") ?? ""))!)
    expect(within(screen.getByRole("group", { name: "Ari Moss" })).getByRole("button", { name: /^Mow fields/ })).toBeTruthy()
    // The squeezed form has no strip.
    cleanup()
    timeline({ compact: true })
    expect(screen.queryByRole("group", { name: "Days of the week" })).toBeNull()
  })

  it("copies an event whose effect is copy, leaving it in place", () => {
    const onEventChange = vi.fn()
    timeline({ editable: true, eventEffect: () => "copy", onEventChange })
    // Keyboard moves are moves; copies come from dragging. The effect is still reported per event.
    fireEvent.keyDown(screen.getByRole("button", { name: /^Mow fields/ }), { key: "ArrowRight" })
    expect(onEventChange.mock.calls[0]![0].effect).toBeUndefined()
  })

  it("reports the days shown for loading, and a continuous month spans three months", () => {
    const onRangeChange = vi.fn()
    const { container } = timeline({ onRangeChange, view: "month", continuous: true })
    const range = onRangeChange.mock.calls.at(-1)![0]
    expect(range).toMatchObject({ first: "2026-09-01", last: "2026-11-30" })
    expect(range.end.toISOString()).toBe("2026-11-30T13:00:00.000Z")
    expect(container.querySelector(".fa-sch-title")?.textContent).toBe("October 2026")
    expect(container.querySelectorAll(".fa-sch-tl-month-seg").length).toBe(3)
  })

  it("shades blocks and names them with the keyboard cursor", async () => {
    const blocks: SchedulerBlock[] = [{ id: "leave", resourceId: "unassigned", start: "2026-10-28", title: "Closed" }]
    const { container } = timeline({ blocks, onSlotSelect: vi.fn() })
    expect(container.querySelector(".fa-sch-tl-block")?.textContent).toBe("Closed")
    fireEvent.focus(screen.getByRole("group", { name: /^Days, 26/ }))
    await waitFor(() => expect(announcer(container).textContent).toBe("Unassigned, Wednesday 28 October, Closed"))
  })

  it("takes drops of the host's items on a row and day", () => {
    // The drop zone contract is DragDrop's; here: rows are zones named by their resource.
    const { container } = timeline({ dropAccept: "work-order", onDrop: vi.fn() })
    const zones = [...container.querySelectorAll("[data-tl-zone]")]
    expect(zones).toHaveLength(3)
    expect(zones.every((zone) => zone.hasAttribute("data-dnd-zone"))).toBe(true)
  })

  it("opens an event's actions on right-click anywhere on its bar, and from the keyboard", async () => {
    const run = vi.fn()
    const actions = defineActions<SchedulerEvent>("job", [{ id: "done", label: "Mark done", group: "manage", run }])
    const { container } = timeline({ editable: true, eventActions: actions, renderEvent: (event) => <span data-testid="content">{event.title}</span> })
    // The bar's own elements, not only the rendered content, open the menu.
    const bar = container.querySelector<HTMLElement>('.fa-sch-tl-ev:has([data-event-id="mow"])')!
    fireEvent.contextMenu(bar.querySelector(".fa-sch-tl-hit")!, { clientX: 10, clientY: 10 })
    const menu = await screen.findByRole("menu", { name: "Actions for Mow fields" })
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Mark done" }))
    await waitFor(() => expect(run).toHaveBeenCalledTimes(1))
    expect(run.mock.calls[0]![0]).toEqual([expect.objectContaining({ id: "mow" })])
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
    // Shift+F10 on the focused event.
    const hedge = screen.getByRole("button", { name: /^Hedge line/ })
    hedge.focus()
    fireEvent.keyDown(hedge, { key: "F10", shiftKey: true })
    expect(await screen.findByRole("menu", { name: "Actions for Hedge line" })).toBeTruthy()
  })
})
