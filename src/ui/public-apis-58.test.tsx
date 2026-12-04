// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { IconLock } from "../icons/generated/icons.js"
import { ConversationLog, type ConversationLogHandle } from "../ai/conversation/index.js"
import { CountBadge } from "../ui/badge/index.js"
import { SparklineCell } from "../ui/data-table/cells/sparkline.js"
import { EntityIdentity } from "../ui/entity/index.js"
import { IconPicker } from "../ui/icon-picker/index.js"
import { ImageInput } from "../ui/image-cropper/index.js"
import { Meter } from "../ui/meter/index.js"
import { MeterCell } from "../ui/meter-cell/index.js"
import { RelationshipCanvas } from "../ui/relationship-canvas/index.js"
import { Surface } from "../ui/surface/index.js"
import { layoutTopology } from "../ui/topology/layout.js"
import { VerticalTabs } from "../ui/vertical-tabs/index.js"

beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    })
  }
})

afterEach(cleanup)

describe("public API additions (#58)", () => {
  it("CountBadge supports short non-numeric labels, icons, and success/warning tones", () => {
    const { container } = render(
      <>
        <CountBadge overlay label="14m" icon={<IconLock />} tone="warning" aria-label="14 minutes remaining" />
        <CountBadge label="OK" tone="success" />
      </>,
    )
    const [overlay, inline] = [...container.querySelectorAll(".fa-count")]
    expect(overlay?.getAttribute("data-count")).toBe("14m")
    expect(overlay?.getAttribute("data-tone")).toBe("warning")
    expect(overlay?.querySelector(".fa-count-icon")).toBeTruthy()
    expect(inline?.textContent).toBe("OK")
    expect(inline?.getAttribute("data-tone")).toBe("success")
  })

  it("IconPicker respects disabled", () => {
    const onValueChange = vi.fn()
    const { container } = render(<IconPicker disabled onValueChange={onValueChange} />)
    expect(container.querySelector(".fa-icon-picker")?.hasAttribute("data-disabled")).toBe(true)
    const search = screen.getByRole("searchbox") as HTMLInputElement
    expect(search.disabled).toBe(true)
    const firstOption = container.querySelector<HTMLElement>(".fa-icon-option")!
    fireEvent.click(firstOption)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it("Meter hides threshold marks when thresholds={false} on tone='data'", () => {
    const { container } = render(<Meter value={95} max={100} tone="data" thresholds={false} aria-label="Licence seats" />)
    const root = container.querySelector(".fa-meter")!
    expect(root.hasAttribute("data-unmarked")).toBe(true)
    expect(root.getAttribute("data-level")).toBe("normal")
  })

  it("EntityIdentity renders an unframed avatar slot and ImageInput accepts aspectRatio", () => {
    const { container } = render(
      <>
        <EntityIdentity tier="header" name="Northstar" avatar={<span data-testid="ctx-avatar">NS</span>} />
        <ImageInput aspectRatio="2/1" aria-label="Banner" />
      </>,
    )
    expect(container.querySelector(".fa-entity-icon")?.hasAttribute("data-avatar")).toBe(true)
    expect(screen.getByTestId("ctx-avatar")).toBeTruthy()
    const tile = container.querySelector<HTMLElement>(".fa-image-input-tile")!
    expect(tile.style.getPropertyValue("--_aspect")).toBe("2")
    expect(tile.hasAttribute("data-wide")).toBe(true)
  })

  it("VerticalTabs.Panel exposes wide and fill layouts", () => {
    const { container } = render(
      <VerticalTabs.Root items={[{ value: "a", label: "Table" }]} defaultValue="a" aria-label="Sections">
        <VerticalTabs.Panel value="a" layout="fill">
          Content
        </VerticalTabs.Panel>
      </VerticalTabs.Root>,
    )
    expect(container.querySelector(".fa-vtabs-panel")?.getAttribute("data-panel-layout")).toBe("fill")
  })

  it("Topology layout propagates edge styles and RelationshipCanvas sets edge styles and controlsInset", () => {
    const topo = layoutTopology([
      { id: "r", parentId: null, label: "Root", data: null },
      { id: "c", parentId: "r", label: "Child", link: { kind: "wired", style: "stale" }, data: null },
    ])
    expect(topo.edges[0]?.style).toBe("stale")

    const { container } = render(
      <RelationshipCanvas
        label="Graph"
        controlsInset={320}
        cards={[
          { id: "a", title: "A", rows: [{ id: "r1", label: "id" }] },
          { id: "b", title: "B", rows: [{ id: "r2", label: "a_id" }] },
        ]}
        edges={[{ id: "e1", from: { card: "a", row: "r1" }, to: { card: "b", row: "r2" }, style: "containment" }]}
      />,
    )
    const root = container.querySelector<HTMLElement>(".fa-relationship")!
    expect(root.style.getPropertyValue("--fa-relationship-controls-inset")).toBe("320px")
  })

  it("SparklineCell and MeterCell set container-responsive collapse attributes", () => {
    const { container } = render(
      <>
        <SparklineCell values={[10, 20, 30]} label="CPU" unit="%" collapseSparkline="lg" />
        <MeterCell value={40} max={100} label="Memory" collapseTrack="sm" />
      </>,
    )
    expect(container.querySelector(".fa-dt-spark-cell")?.getAttribute("data-collapse")).toBe("lg")
    expect(container.querySelector(".fa-meter-cell")?.getAttribute("data-collapse")).toBe("sm")
  })

  it("ConversationLog exposes preserveScrollAnchor via actionsRef", () => {
    const ref = createRef<ConversationLogHandle>()
    render(
      <ConversationLog actionsRef={ref} label="Chat">
        <div>Hello</div>
      </ConversationLog>,
    )
    expect(typeof ref.current?.preserveScrollAnchor).toBe("function")
    const restore = ref.current!.preserveScrollAnchor()
    expect(typeof restore).toBe("function")
    restore()
  })

  it("Surface supports interactive and selected props for pressable list cards", () => {
    const { container } = render(
      <Surface as="a" href="#card" material="card" radius="tile" padding="tile" interactive selected>
        Card link
      </Surface>,
    )
    const el = container.querySelector("a.fa-surface")!
    expect(el.classList.contains("fa-pressable")).toBe(true)
    expect(el.hasAttribute("data-interactive")).toBe(true)
    expect(el.hasAttribute("data-selected")).toBe(true)
  })
})
