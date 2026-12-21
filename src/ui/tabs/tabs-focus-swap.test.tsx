// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, expect, it, vi } from "vitest"
import { Tabs, type TabItem } from "./index.js"

const extras = vi.hoisted(() => {
  let ready!: () => void
  const waiting = new Promise<void>((resolve) => { ready = resolve })
  return { arrive: () => {}, waiting, ready }
})
vi.mock("./tab-extras.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./tab-extras.js")>()
  await new Promise<void>((resolve) => {
    extras.arrive = resolve
    extras.ready()
  })
  return actual
})

const ITEMS: TabItem[] = [
  { value: "a", label: "Alpha", closable: true },
  { value: "b", label: "Beta", closable: true },
]

function Strip() {
  const [items, setItems] = useState(ITEMS)
  return (
    <Tabs.Root defaultValue="a">
      <Tabs.List items={items} aria-label="Files" onClose={(value) => setItems((list) => list.filter((item) => item.value !== value))} />
    </Tabs.Root>
  )
}

afterEach(cleanup)

it("keeps keyboard focus on a tab when the extras arrive", async () => {
  render(<Strip />)
  await extras.waiting
  const tab = screen.getByRole("tab", { name: "Alpha" })
  tab.focus()
  await act(async () => {
    extras.arrive()
    await vi.dynamicImportSettled()
  })
  expect(screen.getByRole("tab", { name: "Alpha" })).toHaveFocus()
})
