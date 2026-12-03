import { useMemo, useRef, useState, type CSSProperties } from "react"
import { Panel, PanelBody } from "../../ui/surface/index.js"
import { Switch } from "../../ui/switch/index.js"
import { Button } from "../../ui/button/index.js"
import { Input } from "../../ui/input/index.js"
import { Popover } from "../../ui/popover/index.js"
import { EntityIdentity } from "../../ui/entity/index.js"
import { defineActions } from "../../ui/actions/index.js"
import { addDays, type IsoDate } from "../../ui/date-picker/index.js"
import { IconSearch } from "../../icons/generated/icons.js"
import { Scheduler, type SchedulerCell, type SchedulerEvent, type SchedulerResource, type SchedulerSlot, type SchedulerSlotDetails } from "../../ui/scheduler/index.js"
import { WEEK_START } from "./scheduler.fixtures.js"

/** A fictional cleaning roster whose cards are coloured by state, as a database stores them. */
type Status = "draft" | "repeating" | "sent" | "failed"
// Colours from the host's data (#45), not the palette.
const STATUS_COLOUR: Record<Status, string> = {
  draft: "#7c3aed", // tokens:allow a colour stored with the shift
  repeating: "#ea580c", // tokens:allow a colour stored with the shift
  sent: "#15803d", // tokens:allow a colour stored with the shift
  failed: "#dc2626", // tokens:allow a colour stored with the shift
}

interface Shift extends SchedulerEvent {
  status: Status
}
interface Cleaner extends SchedulerResource {
  role?: string
}

const CLEANERS: Cleaner[] = [
  { id: "open", title: "Open shifts", sticky: true },
  { id: "hana", title: "Hana Velez", role: "Team lead" },
  { id: "ivo", title: "Ivo Rask", role: "Cleaner" },
  { id: "june", title: "June Abara", role: "Cleaner" },
  { id: "kit", title: "Kit Moreau", role: "Window crew" },
]

const day = (offset: number) => addDays(WEEK_START, offset)
const shift = (id: string, title: string, offset: number, resourceId: string, status: Status): Shift => ({ id, title, start: day(offset), allDay: true, resourceId, status, color: STATUS_COLOUR[status], fill: "solid" })

function shifts(): Shift[] {
  return [
    shift("s1", "Library, level 2", 0, "hana", "sent"),
    shift("s2", "Gym change rooms", 0, "hana", "repeating"),
    shift("s3", "Atrium windows", 0, "kit", "draft"),
    shift("s4", "Cafe deep clean", 1, "ivo", "failed"),
    shift("s5", "Lecture hall A", 1, "june", "sent"),
    shift("s6", "Lecture hall B", 1, "june", "sent"),
    shift("s7", "Lecture hall C", 1, "june", "draft"),
    shift("s8", "Car park stairs", 2, "open", "draft"),
    shift("s9", "Lab bench wipe-down", 3, "ivo", "repeating"),
    shift("s10", "Roof skylights", 4, "kit", "sent"),
  ]
}

/** The day-heading row in the accent, today darker: the timeline's heading tokens. */
const HEADINGS = {
  "--sch-head-bg": "var(--accent-soft)",
  "--sch-head-fg": "var(--accent-text)",
  "--sch-head-today-bg": "var(--accent)",
  "--sch-head-today-fg": "var(--accent-fg)",
} as CSSProperties

/**
 * A roster planner: solid cards in the colour of their state, a themed heading row, people with
 * large portraits, cell menus, a strip that keeps "+" reachable on a full day, and a quick-add
 * popover anchored to the selection that clears it when it closes. Narrow, it is a resource list.
 */
export function RosterPlanner({ narrow = false }: { narrow?: boolean }) {
  const [events, setEvents] = useState(shifts)
  const [weekends, setWeekends] = useState(false)
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("")
  const [draft, setDraft] = useState<{ slot: SchedulerSlot; details: SchedulerSlotDetails } | null>(null)
  const [title, setTitle] = useState("")
  const next = useRef(1)

  const add = (resourceId: string | undefined, start: IsoDate, name: string) => {
    const id = `new-${next.current++}`
    setEvents((current) => [...current, { id, title: name, start, allDay: true, resourceId, status: "draft", color: STATUS_COLOUR.draft, fill: "solid" }])
    setStatus(`Added ${name}`)
  }
  const close = () => {
    draft?.details.clearSelection()
    setDraft(null)
    setTitle("")
  }

  const cellActions = useMemo(
    () =>
      defineActions<SchedulerCell>("roster-cell", [
        {
          id: "add",
          label: "Add shift here",
          group: "manage",
          visible: (cells) => cells.every((cell) => cell.resourceId !== undefined),
          run: ([cell]) => add(cell!.resourceId, cell!.day, "New shift"),
        },
        { id: "day", label: "Go to day", group: "open", run: ([cell]) => setStatus(`Went to ${cell!.day}`) },
      ]),
    [],
  )
  const people = CLEANERS.filter((cleaner) => cleaner.sticky || cleaner.title.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <div className="flex w-full flex-col gap-2" data-testid={narrow ? "scheduler-planner-narrow" : "scheduler-planner"}>
      <Panel className={narrow ? "h-160 w-full max-w-90" : "h-160 w-full min-w-0"}>
        <PanelBody>
          <Scheduler<Shift, Cleaner>
            aria-label="Cleaning roster"
            layout="timeline"
            events={events}
            resources={people}
            hiddenDays={weekends ? undefined : [6, 7]}
            style={HEADINGS}
            cellActions={cellActions}
            slotAffordance="strip"
            compactLayout="resource-list"
            viewSwitch={{ labels: "always" }}
            onSlotSelect={(slot, details) => setDraft({ slot, details })}
            onEventClick={(event) => setStatus(`Opened ${event.title}`)}
            renderResource={(cleaner, { compact }) =>
              cleaner.sticky ? (
                <span className="truncate text-sm font-medium">{cleaner.title}</span>
              ) : (
                <EntityIdentity tier="row" size={compact ? "md" : "lg"} name={cleaner.title} secondary={cleaner.role} portrait={{ name: cleaner.title }} />
              )
            }
            actions={
              <>
                <Input size="sm" icon={<IconSearch />} placeholder="Find a cleaner" aria-label="Find a cleaner" value={query} onChange={(event) => setQuery(event.target.value)} className="w-44" />
                <Switch size="sm" checked={weekends} onCheckedChange={setWeekends} label="Weekends" />
              </>
            }
          />
          <Popover.Root open={draft !== null} onOpenChange={(open) => (open ? undefined : close())}>
            <Popover.Popup anchor={draft?.details.element} title="New shift" size="sm" side="bottom" align="start">
              <form
                className="flex flex-col gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (draft) add(draft.slot.resourceId, draft.slot.days!.start, title.trim() || "New shift")
                  close()
                }}
              >
                <Input size="sm" aria-label="Shift" placeholder="Where" value={title} onChange={(event) => setTitle(event.target.value)} autoFocus />
                <Button size="sm" type="submit">
                  Add
                </Button>
              </form>
            </Popover.Popup>
          </Popover.Root>
        </PanelBody>
      </Panel>
      <p className="h-5 text-xs text-fg-muted" data-testid={narrow ? "planner-status-narrow" : "planner-status"}>
        {status}
      </p>
    </div>
  )
}
