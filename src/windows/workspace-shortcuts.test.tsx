// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { KeymapProvider } from "../ui/keymap/index.js"
import { TooltipProvider } from "../ui/tooltip/index.js"
import { WindowManagerProvider } from "./react.js"
import { createWindowManager } from "./store.js"
import { WORKSPACE_SHORTCUT_IDS, Workspace } from "./workspace.js"

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})
afterEach(cleanup)
afterAll(() => vi.unstubAllGlobals())

function openFocusedManager() {
  const manager = createWindowManager({ storageKey: null, channelName: null })
  const id = manager.open({ kind: "notes", title: "Notes", layout: "floating" })
  manager.focus(id)
  return { manager, id }
}

describe("Workspace keyboard shortcuts (#57)", () => {
  it("registers commands with KeymapProvider and follows user rebindings", () => {
    const { manager, id } = openFocusedManager()
    render(
      <TooltipProvider>
        <KeymapProvider keymap={{ [WORKSPACE_SHORTCUT_IDS.snapLeft]: ["ctrl+alt+1"] }}>
          <WindowManagerProvider manager={manager}>
            <Workspace primary={<p>Home</p>} primaryLabel="Home" />
          </WindowManagerProvider>
        </KeymapProvider>
      </TooltipProvider>,
    )

    // The default Ctrl+Alt+ArrowLeft no longer fires once rebound.
    fireEvent.keyDown(document.body, { key: "ArrowLeft", ctrlKey: true, altKey: true })
    expect(manager.get(id)?.snap).toBeNull()

    // The rebound key snaps the focused window.
    fireEvent.keyDown(document.body, { key: "1", ctrlKey: true, altKey: true })
    expect(manager.get(id)?.snap).toBe("left-half")
  })

  it("can disable built-in shortcuts with shortcuts={false}", () => {
    const { manager, id } = openFocusedManager()
    render(
      <TooltipProvider>
        <WindowManagerProvider manager={manager}>
          <Workspace primary={<p>Home</p>} primaryLabel="Home" shortcuts={false} />
        </WindowManagerProvider>
      </TooltipProvider>,
    )

    fireEvent.keyDown(document.body, { key: "ArrowUp", ctrlKey: true, altKey: true })
    expect(manager.get(id)?.layout).toBe("floating")
  })

  it("respects defaultPrevented on the fallback window listener", () => {
    const { manager, id } = openFocusedManager()
    render(
      <TooltipProvider>
        <WindowManagerProvider manager={manager}>
          <Workspace primary={<p>Home</p>} primaryLabel="Home" />
        </WindowManagerProvider>
      </TooltipProvider>,
    )

    const cancel = (event: KeyboardEvent) => event.preventDefault()
    document.addEventListener("keydown", cancel)
    try {
      fireEvent.keyDown(document.body, { key: "ArrowUp", ctrlKey: true, altKey: true })
      expect(manager.get(id)?.layout).toBe("floating")
    } finally {
      document.removeEventListener("keydown", cancel)
    }
  })
})
