import { useState } from "react"
import { Rules, SectionPage, Specimen } from "../kit.js"
import { Badge, type BadgeTone } from "../../ui/badge/index.js"
import { createDataTableColumns, DataTable, filters, localPage, type DataTableSearch, type DataTableState } from "../../ui/data-table/index.js"
import { Panel, PanelBody } from "../../ui/surface/index.js"
import { ViewTabs, useSavedViews, type SavedView, type ViewQuery } from "../../ui/view-tabs/index.js"

// A fictional IT service desk.
type Status = "New" | "Triage" | "In progress" | "Waiting" | "Resolved"
interface Ticket {
  id: string
  title: string
  status: Status
  assignee: string
  breached: boolean
}

const STATUS_TONES: Record<Status, BadgeTone> = { New: "neutral", Triage: "info", "In progress": "accent", Waiting: "warning", Resolved: "success" }

const TICKETS: Ticket[] = (
  [
    ["INC-2041", "Printer offline on level 3", "New", "", false],
    ["REQ-1187", "New starter laptop for Finance", "New", "", false],
    ["INC-2043", "VPN drops every few minutes", "Triage", "Ada Ferreira", true],
    ["INC-2038", "Shared mailbox not syncing", "Triage", "Jonah Pike", false],
    ["INC-2036", "Badge reader rejects visitors", "In progress", "Jonah Pike", true],
    ["INC-2029", "File server near capacity", "In progress", "Sami Okoro", false],
    ["REQ-1179", "Licence for drawing software", "Waiting", "Ada Ferreira", false],
    ["INC-2031", "Wi-Fi dead spot in meeting room 2", "In progress", "Sami Okoro", false],
    ["INC-2017", "Phone handset buzzes on calls", "Waiting", "", true],
    ["INC-2010", "Password reset for contractor", "Resolved", "Jonah Pike", false],
    ["INC-2012", "Monitor flicker at hot desk 14", "Resolved", "Sami Okoro", false],
  ] as const
).map(([id, title, status, assignee, breached]) => ({ id, title, status, assignee, breached }))

const col = createDataTableColumns<Ticket>()
const columns = col.columns([
  col.accessor("id", { header: "Ticket", width: 7, sortable: true }),
  col.accessor("title", { header: "Title", width: 16, cardRole: "title", sortable: true }),
  col.accessor("status", {
    header: "Status",
    width: 8,
    priority: 1,
    sortable: true,
    cell: ({ row }) => <Badge tone={STATUS_TONES[row.original.status]}>{row.original.status}</Badge>,
    filter: filters.options({ field: "status", options: Object.keys(STATUS_TONES).map((status) => ({ value: status, label: status })) }),
  }),
  col.accessor("assignee", {
    header: "Assignee",
    width: 9,
    priority: 2,
    sortable: true,
    cell: ({ row }) => row.original.assignee || <span className="text-fg-muted">Unassigned</span>,
    filter: filters.options({ field: "assignee", options: ["Ada Ferreira", "Jonah Pike", "Sami Okoro"].map((name) => ({ value: name, label: name })), nullable: true }),
  }),
  col.accessor("breached", {
    header: "Target",
    filterOnly: true,
    filter: filters.boolean({ field: "breached", labels: { true: "Breached", false: "Within target" } }),
  }),
])

const search: DataTableSearch<Ticket> = {
  fields: [
    { field: "id", value: (row) => row.id },
    { field: "title", value: (row) => row.title },
  ],
  placeholder: "Search tickets",
}

const OPEN = { id: "status", value: { op: "notIn", values: ["Resolved"] } }
const BY_ID = [{ id: "id", desc: false }]

const VIEWS: SavedView[] = [
  { id: "open", label: "Open", builtIn: true, query: { filters: [OPEN], sorting: BY_ID } },
  { id: "breached", label: "Breached", builtIn: true, attention: "danger", query: { filters: [OPEN, { id: "breached", value: { op: "eq", value: true } }], sorting: BY_ID } },
  { id: "unassigned", label: "Unassigned", builtIn: true, attention: "warning", query: { filters: [OPEN, { id: "assignee", value: { op: "isEmpty" } }], sorting: BY_ID } },
  { id: "jonah", label: "Jonah's", query: { filters: [OPEN, { id: "assignee", value: { op: "in", values: ["Jonah Pike"] } }], sorting: BY_ID } },
  { id: "all", label: "All", builtIn: true, query: { filters: [], sorting: BY_ID } },
]

const EVERY_ROW = { pageIndex: 0, pageSize: TICKETS.length }
const countTickets = (query: ViewQuery) => localPage(TICKETS, columns, { ...query, pagination: EVERY_ROW }, search).count

function SavedTicketViews() {
  const views = useSavedViews({ defaultViews: VIEWS, count: countTickets })
  const [own, setOwn] = useState<Pick<DataTableState, "pagination" | "selection">>({ pagination: { pageIndex: 0, pageSize: 25 }, selection: {} })
  const state: DataTableState = { ...own, ...views.query }
  const page = localPage(TICKETS, columns, state, search)
  return (
    <div className="flex h-130 w-full flex-col gap-panels">
      <ViewTabs
        aria-label="Ticket views"
        views={views.views}
        selectedId={views.selected.id}
        onSelectedIdChange={(id) => {
          views.select(id)
          setOwn((current) => ({ ...current, pagination: { ...current.pagination, pageIndex: 0 } }))
        }}
        onSave={views.save}
        onSaveAs={views.saveAs}
        onReset={views.reset}
        onRemove={views.remove}
      />
      <Panel className="min-h-0 flex-1" aria-label={`${views.selected.label} tickets`}>
        <PanelBody className="flex min-h-0 flex-col">
          <DataTable
            id="view-tabs-tickets"
            label="Tickets"
            noun={{ one: "ticket", other: "tickets" }}
            rows={page.rows}
            rowCount={page.count}
            columns={columns}
            getRowId={(ticket) => ticket.id}
            getRowLabel={(ticket) => ticket.title}
            selectable={false}
            search={search}
            state={state}
            onStateChange={(next) => {
              views.setQuery({ filters: next.filters, sorting: next.sorting, search: next.search ?? "" })
              setOwn({ pagination: next.pagination, selection: next.selection })
            }}
          />
        </PanelBody>
      </Panel>
    </div>
  )
}

function NarrowViews() {
  const views = useSavedViews({ defaultViews: VIEWS, count: countTickets })
  return (
    <div className="w-full max-w-90">
      <ViewTabs aria-label="Narrow ticket views" views={views.views} selectedId={views.selected.id} onSelectedIdChange={views.select} onSaveAs={views.saveAs} onRemove={views.remove} />
    </div>
  )
}

export default function ViewTabsSection() {
  return (
    <SectionPage>
      <Specimen
        title="Saved views"
        description="Each tab is a saved query with its count. Breached and Unassigned are exception views: their dot shows while they match anything. Change a filter, the search or the sort and the tab shows the unsaved dot; the menu after the tabs saves it, saves it as a new view or resets it. Jonah's is a person's own view, so it can be deleted."
        layout="stack"
        wide
      >
        <SavedTicketViews />
      </Specimen>

      <Specimen title="Narrow containers" description="Tabs that do not fit move into More, keeping their counts and dots." layout="stack">
        <NarrowViews />
      </Specimen>

      <Rules
        do={[
          "Give every lens the same query: a table, a board and a pivot of one view show the same rows.",
          "Mark a view with attention only when its rows are a problem to clear, such as breached or unassigned work.",
          "Persist views from onViewsChange; keep unsaved edits in the hook.",
          "Put the open view's rows in a Panel directly under the tabs.",
        ]}
        dont={[
          "Do not add a strip of exception cards above the tabs: the attention dot and count say the same thing.",
          "Do not use views for navigation between unrelated screens; use Tabs or the sidebar.",
        ]}
      />
    </SectionPage>
  )
}
