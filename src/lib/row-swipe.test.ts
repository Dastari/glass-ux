// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createRowSwipe, type RowSwipeController, type SwipeSide } from "./row-swipe.js"

let controllers: RowSwipeController[] = []
let clock = 0
/** Time between events (ms). */
let step = 200

function pointer(type: string, target: EventTarget, x: number, y: number, init: PointerEventInit = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y })
  Object.defineProperties(event, {
    pointerType: { value: init.pointerType ?? "touch" },
    pointerId: { value: 1 },
    isPrimary: { value: true },
    timeStamp: { value: (clock += step) },
  })
  target.dispatchEvent(event)
}

function list(sides: SwipeSide[] = ["end"], dir = "ltr") {
  const root = document.createElement("div")
  root.style.direction = dir
  root.innerHTML = `<div class="row" tabindex="-1" style="direction:${dir}">One</div><div class="row" tabindex="-1" style="direction:${dir}">Two</div>`
  document.body.append(root)
  const shown: SwipeSide[] = []
  let tray: HTMLElement | null = null
  const controller = createRowSwipe(root, {
    rowOf: (target) => target.closest<HTMLElement>(".row"),
    offers: (_, side) => sides.includes(side),
    show: (row, side) => {
      shown.push(side)
      tray = document.createElement("button")
      Object.defineProperty(tray, "offsetWidth", { value: 100 })
      row.append(tray)
      return tray
    },
    hide: () => tray?.remove(),
  })
  controllers.push(controller)
  const [one, two] = [...root.children] as [HTMLElement, HTMLElement]
  return { root, one, two, shown, controller }
}

/** Press at the middle of the window, then move by each offset. */
function drag(row: HTMLElement, offsets: [number, number][], from = 500) {
  pointer("pointerdown", row, from, 300)
  for (const [x, y] of offsets) pointer("pointermove", row, from + x, 300 + y)
}
const lift = (row: HTMLElement, x: number, from = 500) => pointer("pointerup", row, from + x, 300)

beforeEach(() => {
  vi.useFakeTimers()
  step = 200
})
afterEach(() => {
  for (const controller of controllers) controller.destroy()
  controllers = []
  document.body.replaceChildren()
  vi.useRealTimers()
})

describe("createRowSwipe", () => {
  it("opens past half way and stops at the buttons, however far the finger goes", () => {
    const { one, shown } = list()
    drag(one, [[-40, 0], [-400, 5]])
    expect(Number.parseFloat(one.style.translate)).toBe(-100)
    lift(one, -400)
    expect(shown).toEqual(["end"])
    expect(one.dataset.swipeRow).toBe("open")
  })

  it("goes back when let go early", () => {
    const { one } = list()
    drag(one, [[-20, 0], [-30, 0]])
    lift(one, -30)
    expect(one.dataset.swipeRow).toBe("closing")
    vi.runAllTimers()
    expect(one.style.translate).toBe("")
    expect(one.querySelector("button")).toBeNull()
  })

  it("opens and closes on a flick, whatever the distance", () => {
    const { one } = list()
    step = 16
    drag(one, [[-15, 0], [-30, 0]])
    lift(one, -30)
    expect(one.dataset.swipeRow).toBe("open")
    drag(one, [[15, 0], [30, 0]], 400)
    lift(one, 30, 400)
    expect(one.dataset.swipeRow).toBe("closing")
  })

  it("leaves vertical and diagonal movement, the mouse and the window's edges alone", () => {
    const { one, shown } = list()
    drag(one, [[-12, 14], [-200, 14]])
    lift(one, -200)
    pointer("pointerdown", one, 500, 300, { pointerType: "mouse" })
    pointer("pointermove", one, 300, 300)
    drag(one, [[-200, 0]], window.innerWidth - 10)
    drag(one, [[200, 0]], 10)
    expect(shown).toEqual([])
  })

  it("shows only sides with actions, by reading direction", () => {
    const ltr = list(["end"])
    drag(ltr.one, [[60, 0]])
    lift(ltr.one, 60)
    expect(ltr.shown).toEqual([])
    const rtl = list(["end"], "rtl")
    drag(rtl.one, [[80, 0]])
    lift(rtl.one, 80)
    expect(rtl.shown).toEqual(["end"])
    expect(Number.parseFloat(rtl.one.style.translate)).toBe(100)
  })

  it("keeps one row open across lists, and closes on a press elsewhere, scrolling and Escape", () => {
    const first = list()
    const second = list()
    const open = (row: HTMLElement) => {
      drag(row, [[-90, 0]])
      lift(row, -90)
      expect(row.dataset.swipeRow).toBe("open")
    }
    open(first.one)
    open(second.two)
    expect(first.one.dataset.swipeRow).not.toBe("open")
    pointer("pointerdown", document.body, 500, 10)
    expect(second.two.dataset.swipeRow).toBe("closing")
    vi.runAllTimers()
    open(first.one)
    document.dispatchEvent(new Event("scroll"))
    expect(first.one.dataset.swipeRow).toBe("closing")
    vi.runAllTimers()
    open(first.one)
    const outer = vi.fn()
    document.addEventListener("keydown", outer)
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
    document.removeEventListener("keydown", outer)
    expect(first.one.dataset.swipeRow).toBe("closing")
    expect(outer).not.toHaveBeenCalled()
  })

  it("closes on a tap of the open row without pressing it", () => {
    const { one } = list()
    const click = vi.fn()
    one.addEventListener("click", click)
    drag(one, [[-90, 0]])
    lift(one, -90)
    pointer("pointerdown", one, 400, 300)
    pointer("pointerup", one, 400, 300)
    one.click()
    expect(click).not.toHaveBeenCalled()
    expect(one.dataset.swipeRow).toBe("closing")
    vi.runAllTimers()
    one.click()
    expect(click).toHaveBeenCalledOnce()
  })

  it("returns focus to the row, and forgets a row that left the page", () => {
    const { one, two, controller } = list()
    drag(one, [[-90, 0]])
    lift(one, -90)
    one.querySelector("button")!.focus()
    controller.close()
    vi.runAllTimers()
    expect(document.activeElement).toBe(one)
    drag(two, [[-90, 0]])
    lift(two, -90)
    two.remove()
    controller.prune()
    expect(two.dataset.swipeRow).toBeUndefined()
  })
})
