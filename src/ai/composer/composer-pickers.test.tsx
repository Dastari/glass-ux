// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { IconDesktop, IconOrganisation, IconShield, IconShieldCheck } from "../../icons/generated/icons.js"
import { defineEntityKinds } from "../entities.js"
import { EntityResolverProvider } from "../entity-chip/index.js"
import type { AiAttachment, EntityRef } from "../types.js"
import {
  Composer,
  type ComposerAccessMode,
  type ComposerModelOption,
  type ComposerModelProvider,
} from "./index.js"

const KINDS = defineEntityKinds({
  endpoint: { icon: IconDesktop, noun: "Endpoint", plural: "Endpoints", segment: "endpoints" },
  organisation: { icon: IconOrganisation, noun: "Organisation", plural: "Organisations", segment: "organisations" },
})

const ENTITIES: EntityRef[] = [
  { kind: "endpoint", id: "c106", label: "NST-C106", meta: "Windows 11" },
  { kind: "endpoint", id: "c108", label: "NST-C108", meta: "macOS 15" },
  { kind: "organisation", id: "northstar", label: "Northstar Studio", code: "NST" },
]

const RESOLVER = {
  kinds: KINDS,
  actions: () => undefined,
  preview: () => undefined,
  search: (query: string) => {
    const q = query.trim().toLowerCase()
    return q
      ? ENTITIES.filter((entity) => entity.label.toLowerCase().includes(q) || entity.id.toLowerCase().includes(q))
      : ENTITIES
  },
}

const PROVIDERS: ComposerModelProvider[] = [
  { id: "aurora", label: "Aurora" },
  { id: "claude", label: "Anthropic" },
]

const MODELS: ComposerModelOption[] = [
  {
    id: "aurora-pro",
    name: "Aurora 4 Pro",
    shortName: "4 Pro",
    provider: "aurora",
    efforts: [
      { id: "low", label: "Low" },
      { id: "high", label: "High" },
    ],
    defaultEffort: "high",
    favorite: true,
    shortcut: "Ctrl+1",
  },
  {
    id: "sonnet-4",
    name: "Claude Sonnet 4",
    shortName: "Sonnet 4",
    provider: "claude",
    efforts: [
      { id: "medium", label: "Medium" },
      { id: "extra", label: "Extra" },
    ],
    defaultEffort: "medium",
    favorite: false,
    shortcut: "Ctrl+2",
  },
]

const MODES: ComposerAccessMode[] = [
  { id: "full", label: "Full access", icon: <IconShieldCheck /> },
  { id: "ask", label: "Ask before acting", icon: <IconShield /> },
]

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("Composer model picker", () => {
  it("opens the multi-pane picker, filters by provider and search, selects models, efforts and favorites", async () => {
    const onModelChange = vi.fn()
    const onEffortChange = vi.fn()
    const onToggleFavorite = vi.fn()
    const onAccessModeChange = vi.fn()

    function Harness() {
      const [selectedModel, setSelectedModel] = useState("aurora-pro")
      const [selectedEffort, setSelectedEffort] = useState("high")
      const [accessMode, setAccessMode] = useState("full")
      return (
        <Composer
          models={MODELS}
          modelProviders={PROVIDERS}
          selectedModel={selectedModel}
          selectedEffort={selectedEffort}
          onModelChange={(id, effort) => {
            setSelectedModel(id)
            if (effort) setSelectedEffort(effort)
            onModelChange(id, effort)
          }}
          onEffortChange={(effort) => {
            setSelectedEffort(effort)
            onEffortChange(effort)
          }}
          onToggleFavoriteModel={onToggleFavorite}
          accessModes={MODES}
          accessMode={accessMode}
          onAccessModeChange={(mode) => {
            setAccessMode(mode)
            onAccessModeChange(mode)
          }}
        />
      )
    }

    render(<Harness />)

    const trigger = screen.getByRole("button", { name: "Model: 4 Pro High" })
    fireEvent.click(trigger)

    // Provider rail + search + effort pane render
    expect(await screen.findByRole("tablist", { name: "Providers" })).toBeTruthy()
    const search = screen.getByRole("searchbox", { name: "Search models…" })
    expect(screen.getByRole("radiogroup", { name: "Thinking level" })).toBeTruthy()

    // Switch thinking level to Low
    fireEvent.click(screen.getByRole("radio", { name: "Low" }))
    expect(onEffortChange).toHaveBeenCalledWith("low")

    // Filter via search to find Claude Sonnet 4 across providers
    fireEvent.change(search, { target: { value: "sonnet" } })
    const sonnetOption = screen.getByRole("option", { name: /Claude Sonnet 4/ })
    fireEvent.click(sonnetOption)
    expect(onModelChange).toHaveBeenCalledWith("sonnet-4", "medium")

    // Star Sonnet 4
    fireEvent.click(screen.getByRole("button", { name: "Star Claude Sonnet 4" }))
    expect(onToggleFavorite).toHaveBeenCalledWith("sonnet-4")

    // Access mode footer button
    const modeTrigger = screen.getByRole("button", { name: "Access mode" })
    fireEvent.click(modeTrigger)
    fireEvent.click(await screen.findByRole("menuitem", { name: "Ask before acting" }))
    expect(onAccessModeChange).toHaveBeenCalledWith("ask")
  })

  it("switches models directly via keyboard shortcuts from the composer textarea", () => {
    const onModelChange = vi.fn()
    render(
      <Composer
        models={MODELS}
        selectedModel="aurora-pro"
        selectedEffort="high"
        onModelChange={onModelChange}
      />,
    )
    const box = screen.getByRole("textbox")
    fireEvent.keyDown(box, { key: "2", ctrlKey: true })
    expect(onModelChange).toHaveBeenCalledWith("sonnet-4", "medium")
  })
})

describe("Composer context picker", () => {
  it("filters by entity kind rail, toggles entities in place, and clears attached context", async () => {
    function Harness() {
      const [context, setContext] = useState<EntityRef[]>([ENTITIES[0]!])
      return (
        <EntityResolverProvider resolver={RESOLVER}>
          <Composer context={context} onContextChange={setContext} />
          <output data-testid="ctx">{context.map((e) => e.id).join(",")}</output>
        </EntityResolverProvider>
      )
    }

    render(<Harness />)

    const trigger = screen.getByRole("button", { name: "Context 1" })
    fireEvent.click(trigger)

    const rail = await screen.findByRole("tablist", { name: "Context categories" })
    expect(within(rail).getByRole("tab", { name: "Endpoints" })).toBeTruthy()
    expect(within(rail).getByRole("tab", { name: "Organisations" })).toBeTruthy()

    // Filter to Organisations and attach Northstar Studio
    fireEvent.click(within(rail).getByRole("tab", { name: "Organisations" }))
    const northstar = await screen.findByRole("option", { name: /Northstar Studio/ })
    fireEvent.click(northstar)
    expect(screen.getByTestId("ctx").textContent).toBe("c106,northstar")

    // Clear all attached context
    fireEvent.click(screen.getByRole("button", { name: "Clear" }))
    expect(screen.getByTestId("ctx").textContent).toBe("")
  })
})

describe("Composer attachment support", () => {
  it("renders image previews as thumbnail cards and non-images as file chips, with preview & remove", () => {
    const onPreview = vi.fn()
    const onRemove = vi.fn()
    const attachments: AiAttachment[] = [
      { id: "img-1", name: "screen.png", size: 24_000, mime: "image/png", state: "ready", previewUrl: "blob:screen" },
      { id: "log-1", name: "syslog.txt", size: 4_096, mime: "text/plain", state: "ready" },
    ]

    const { container } = render(
      <Composer
        attachments={attachments}
        onPreviewAttachment={onPreview}
        onRemoveAttachment={onRemove}
      />,
    )

    expect(container.querySelectorAll(".fa-ai-attachment-card")).toHaveLength(1)
    expect(container.querySelectorAll(".fa-ai-attachment")).toHaveLength(1)

    fireEvent.click(screen.getByRole("button", { name: "Preview screen.png" }))
    expect(onPreview).toHaveBeenCalledWith(attachments[0])

    fireEvent.click(screen.getByRole("button", { name: "Remove screen.png" }))
    expect(onRemove).toHaveBeenCalledWith("img-1")
  })

  it("attaches pasted files and dropped files filtered by accept, and enables sending with ready attachments alone", async () => {
    const onAttach = vi.fn()
    const onSend = vi.fn()
    const readyAttachment: AiAttachment = {
      id: "img-1",
      name: "clip.png",
      size: 12_000,
      mime: "image/png",
      state: "ready",
      previewUrl: "blob:clip",
    }

    const { container } = render(
      <Composer
        accept="image/*"
        attachments={[readyAttachment]}
        onAttach={onAttach}
        onSend={onSend}
      />,
    )

    // Paste an image file + a rejected pdf
    const png = new File(["png"], "pasted.png", { type: "image/png" })
    const pdf = new File(["pdf"], "doc.pdf", { type: "application/pdf" })
    const box = screen.getByRole("textbox")
    fireEvent.paste(box, {
      clipboardData: {
        files: [png, pdf],
        items: [],
        getData: () => "",
      },
    })
    expect(onAttach).toHaveBeenCalledWith([png])

    // Drag and drop an image file onto the composer
    const composer = container.querySelector(".fa-ai-composer")!
    await act(async () => {
      fireEvent.dragEnter(composer, { dataTransfer: { types: ["Files"] } })
    })
    expect(composer.hasAttribute("data-dragging")).toBe(true)
    await act(async () => {
      fireEvent.drop(composer, {
        dataTransfer: { types: ["Files"], files: [png] },
      })
    })
    expect(composer.hasAttribute("data-dragging")).toBe(false)
    expect(onAttach).toHaveBeenCalledTimes(2)

    // Sending with empty text works when a ready attachment is attached
    const sendBtn = screen.getByRole("button", { name: "Send" })
    fireEvent.click(sendBtn)
    await waitFor(() => expect(onSend).toHaveBeenCalledWith(""))
  })
})
