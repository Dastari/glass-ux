import { useRef, useState, type ReactNode } from "react";
import { Badge, type BadgeTone } from "../../ui/badge/index.js";
import { createDataTableColumns, DataTable, filters, localPage, type DataTableSearch, type DataTableState } from "../../ui/data-table/index.js";
import { FactList } from "../../ui/fact-list/index.js";
import { IconArrowLeft, IconCheck, IconColumns, IconGrid, IconTable, IconUser } from "../../icons/generated/icons.js";
import { SearchField } from "../../ui/input/index.js";
import { useLocale } from "../../lib/locale/index.js";
import { Kanban, KanbanCard, type KanbanColumn } from "../../ui/kanban/index.js";
import { PivotGrid, pivotCounts } from "../../ui/pivot-grid/index.js";
import { RecordPane, useRecordStepper, type RecordPaneAction } from "../../ui/record-pane/index.js";
import { Segmented } from "../../ui/segmented/index.js";
import { Panel, PanelBody } from "../../ui/surface/index.js";
import { ViewTabs, useSavedViews, type SavedView, type ViewQuery } from "../../ui/view-tabs/index.js";

// Fictional maintenance work orders. Today is fixed so the overdue view stays stable.
const TODAY = "2026-12-10";
const ME = "Avery Quinn";

type Stage = "logged" | "scheduled" | "in_progress" | "verify" | "done";
type Lens = "table" | "board" | "pivot";

const STAGES: { id: Stage; label: string; tone: BadgeTone }[] = [
  { id: "logged", label: "Logged", tone: "neutral" },
  { id: "scheduled", label: "Scheduled", tone: "info" },
  { id: "in_progress", label: "In progress", tone: "accent" },
  { id: "verify", label: "Sign-off", tone: "warning" },
  { id: "done", label: "Done", tone: "success" },
];
const STAGE = Object.fromEntries(STAGES.map((stage) => [stage.id, stage])) as Record<Stage, (typeof STAGES)[number]>;
const SITES = ["Harbour Depot", "Cedar Substation", "Ridge Plant", "North Yard"];
const PEOPLE = ["Avery Quinn", "Noor Haddad", "Mira Rowan", "Jun Park", "Sol Ibarra"];

interface WorkOrder {
  id: string;
  title: string;
  site: string;
  assignee: string;
  stage: Stage;
  due: string;
  summary: string;
}

const ORDERS: WorkOrder[] = (
  [
    ["Replace relay bank B2", "Cedar Substation", ME, "in_progress", "2026-12-08", "Thermal scan showed an 18 °C rise across the phase 2 contacts."],
    ["Calibrate crane load cell", "Harbour Depot", "Noor Haddad", "scheduled", "2026-12-09", "Gantry crane 3 drifted 4.2% during the weekly proof lift."],
    ["Inspect manifold relief valves", "Ridge Plant", ME, "scheduled", "2026-12-11", "Quarterly inspection of three relief valves along compressor hall A."],
    ["Repair gate intercom relay", "North Yard", "", "logged", "2026-12-09", "South gate call button fails to release the solenoid in wet weather."],
    ["Flush heat exchanger loop 2", "Ridge Plant", "Mira Rowan", "verify", "2026-12-12", "Loop 2 flushed and refilled. Flow test readings attached for sign-off."],
    ["Replace dock leveller hose", "Harbour Depot", "Jun Park", "in_progress", "2026-12-10", "Weeping hose on dock 7 leveller. Dock closed until repaired."],
    ["Test emergency lighting, block C", "North Yard", "Sol Ibarra", "verify", "2026-12-15", "Discharge test complete. Two fittings replaced."],
    ["Re-torque transformer T4 bushings", "Cedar Substation", "Noor Haddad", "logged", "2026-12-18", "Annual torque check on the bushings."],
    ["Clear blocked storm drain at gate 2", "North Yard", "", "logged", "2026-12-07", "Water pooling across the main entry after rain."],
    ["Service forklift FL-12", "Harbour Depot", "Jun Park", "done", "2026-12-04", "500 hour service."],
    ["Replace pump seal P-201", "Ridge Plant", "Mira Rowan", "in_progress", "2026-12-06", "Mechanical seal leaking. Standby pump running."],
    ["Thermographic survey, switchroom 1", "Cedar Substation", ME, "verify", "2026-12-09", "Survey images uploaded. One hot joint flagged for follow-up."],
    ["Repaint bay 3 floor markings", "Harbour Depot", "", "logged", "2026-12-22", "Walkway lines worn through at the turning circle."],
    ["Inspect roof anchor points", "Ridge Plant", "Sol Ibarra", "scheduled", "2026-12-12", "Annual certification of 14 fall-arrest anchors."],
    ["Swap UPS batteries, control room", "Cedar Substation", "Noor Haddad", "scheduled", "2026-12-11", "Runtime test fell to 6 minutes against a 20 minute target."],
    ["Replace yard lighting photocell", "North Yard", "Sol Ibarra", "in_progress", "2026-12-14", "Pole 4 stays on during the day."],
    ["Investigate conveyor C3 vibration", "Harbour Depot", ME, "logged", "2026-12-13", "Vibration on the tail pulley more than doubled."],
    ["Fire door closer adjustment", "North Yard", "Jun Park", "verify", "2026-12-08", "Door N12 does not latch. Closer speed adjusted."],
    ["Clean cooling tower basin", "Ridge Plant", "", "scheduled", "2026-12-16", "Quarterly clean and biocide dose."],
    ["Earth grid resistance test", "Cedar Substation", "", "logged", "2026-12-11", "Five-yearly fall-of-potential test."],
    ["Repair weighbridge load cell", "North Yard", ME, "in_progress", "2026-12-09", "Reading 40 kg high on the empty deck."],
    ["Backflow preventer test", "Ridge Plant", "Sol Ibarra", "verify", "2026-12-11", "Annual test passed; certificate attached."],
  ] as const
).map(([title, site, assignee, stage, due, summary], index) => ({ id: `WO-${4101 + index}`, title, site, assignee, stage, due, summary }));

const overdue = (order: WorkOrder) => order.stage !== "done" && order.due < TODAY;

function Due({ order }: { order: WorkOrder }) {
  const date = new Date(`${order.due}T00:00:00Z`).toLocaleDateString(useLocale(), { day: "numeric", month: "short", timeZone: "UTC" });
  return overdue(order) ? <span className="font-medium text-danger-text">{date} (overdue)</span> : <>{date}</>;
}

const col = createDataTableColumns<WorkOrder>();
const columns = col.columns([
  col.accessor("id", { header: "Order", pin: true, width: 6, cardRole: "subtitle", sortable: true }),
  col.accessor("title", { header: "Title", pin: true, width: 15, cardRole: "title", sortable: true }),
  col.accessor("stage", {
    header: "Stage",
    width: 8,
    priority: 1,
    cardRole: "status",
    sortable: true,
    cell: ({ row }) => <Badge tone={STAGE[row.original.stage].tone}>{STAGE[row.original.stage].label}</Badge>,
    filter: filters.options({ field: "stage", options: STAGES.map((stage) => ({ value: stage.id, label: stage.label })) }),
  }),
  col.accessor("site", { header: "Site", width: 9, priority: 3, sortable: true, filter: filters.options({ field: "site", options: SITES.map((site) => ({ value: site, label: site })) }) }),
  col.accessor("assignee", {
    header: "Assignee",
    width: 9,
    priority: 2,
    sortable: true,
    cell: ({ row }) => row.original.assignee || <span className="text-fg-muted">Unassigned</span>,
    filter: filters.options({ field: "assignee", options: PEOPLE.map((person) => ({ value: person, label: person })), nullable: true }),
  }),
  col.accessor("due", { header: "Due", width: 10, priority: 1, sortable: true, cell: ({ row }) => <Due order={row.original} /> }),
  col.accessor((order) => overdue(order), { id: "overdue", header: "Overdue", filterOnly: true, filter: filters.boolean({ field: "overdue", labels: { true: "Overdue", false: "On time" } }) }),
]);

const search: DataTableSearch<WorkOrder> = {
  fields: [
    { field: "id", value: (order) => order.id },
    { field: "title", value: (order) => order.title },
  ],
  placeholder: "Search work orders",
};

const OPEN = { id: "stage", value: { op: "notIn", values: ["done"] } };
const BY_DUE = [{ id: "due", desc: false }];
const VIEWS: SavedView<ViewQuery, Lens>[] = [
  { id: "open", label: "Open", builtIn: true, query: { filters: [OPEN], sorting: BY_DUE } },
  { id: "overdue", label: "Overdue", builtIn: true, attention: "danger", query: { filters: [{ id: "overdue", value: { op: "eq", value: true } }], sorting: BY_DUE } },
  { id: "unassigned", label: "Unassigned", builtIn: true, attention: "warning", query: { filters: [OPEN, { id: "assignee", value: { op: "isEmpty" } }], sorting: BY_DUE } },
  { id: "mine", label: "Mine", builtIn: true, lens: "board", query: { filters: [OPEN, { id: "assignee", value: { op: "in", values: [ME] } }], sorting: BY_DUE } },
  { id: "signoff", label: "Sign-off", builtIn: true, query: { filters: [{ id: "stage", value: { op: "in", values: ["verify"] } }], sorting: BY_DUE } },
  { id: "all", label: "All", builtIn: true, lens: "pivot", query: { filters: [], sorting: [{ id: "id", desc: false }] } },
];

const NEXT: Partial<Record<Stage, Stage>> = { logged: "scheduled", scheduled: "in_progress", in_progress: "verify", verify: "done" };

/** Saved views over work orders, drawn as a table, a board or a pivot, with a record pane that steps through the open view. */
export default function ViewsTemplate() {
  const [orders, setOrders] = useState(ORDERS);
  const everyRow = { pageIndex: 0, pageSize: orders.length };
  const views = useSavedViews<ViewQuery, Lens>({
    defaultViews: VIEWS,
    defaultLens: "table",
    count: (query) => localPage(orders, columns, { ...query, pagination: everyRow }, search).count,
  });
  const [own, setOwn] = useState<Pick<DataTableState, "pagination" | "selection">>({ pagination: { pageIndex: 0, pageSize: 25 }, selection: {} });
  const [openId, setOpenId] = useState<string | null>(null);
  const pane = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  // Every row the view matches, in its order: the lenses and the pane's stepping all read it.
  const matched = localPage(orders, columns, { ...views.query, pagination: everyRow }, search).rows;
  const state: DataTableState = { ...own, ...views.query };
  const page = matched.slice(own.pagination.pageIndex * own.pagination.pageSize, (own.pagination.pageIndex + 1) * own.pagination.pageSize);
  const open = orders.find((order) => order.id === openId);

  const show = (id: string | null) => {
    setOpenId(id);
    if (id) requestAnimationFrame(() => pane.current?.focus({ preventScroll: true }));
  };
  const openFrom = (id: string) => {
    opener.current = document.activeElement as HTMLElement;
    show(id);
  };
  const close = () => {
    setOpenId(null);
    opener.current?.focus();
  };
  const stepper = useRecordStepper(
    matched.map((order) => order.id),
    openId,
    show,
  );
  const update = (id: string, patch: Partial<WorkOrder>) => setOrders((current) => current.map((order) => (order.id === id ? { ...order, ...patch } : order)));

  const actions = (order: WorkOrder): RecordPaneAction[] => {
    // Move on first, from the order the person saw: the change may take the record out of the view.
    const act = (patch: Partial<WorkOrder>) => () => {
      stepper.advance(order.id);
      update(order.id, patch);
    };
    const next = NEXT[order.stage];
    return [
      ...(order.assignee ? [] : [{ id: "take", label: "Take", shortcut: "t", icon: <IconUser />, onRun: act({ assignee: ME }) }]),
      ...(order.stage === "verify" ? [{ id: "return", label: "Return", shortcut: "r", icon: <IconArrowLeft />, onRun: act({ stage: "in_progress" }) }] : []),
      ...(next ? [{ id: "advance", label: order.stage === "verify" ? "Sign off" : `Move to ${STAGE[next].label}`, shortcut: "m", variant: "primary" as const, icon: <IconCheck />, onRun: act({ stage: next }) }] : []),
    ];
  };

  const lensSwitch = (
    <Segmented
      size="sm"
      iconOnly
      aria-label="Show as"
      value={views.lens ?? "table"}
      onValueChange={views.setLens}
      options={[
        { value: "table", label: "Table", icon: <IconTable /> },
        { value: "board", label: "Board", icon: <IconColumns /> },
        { value: "pivot", label: "Pivot", icon: <IconGrid /> },
      ]}
    />
  );

  // The board and the pivot have no table toolbar, so they search here.
  const searchRow = (
    <div className="w-full max-w-80">
      <SearchField size="sm" aria-label="Search work orders" placeholder="Search work orders" value={views.query.search ?? ""} onValueChange={(value) => views.setQuery({ search: value })} />
    </div>
  );

  const counts = pivotCounts(matched, (order) => order.site, (order) => order.stage);
  const lenses: Record<Lens, ReactNode> = {
    table: (
      <DataTable
        id="template-work-orders"
        label="Work orders"
        noun={{ one: "work order", other: "work orders" }}
        rows={page}
        rowCount={matched.length}
        columns={columns}
        getRowId={(order) => order.id}
        getRowLabel={(order) => order.title}
        selectable={false}
        search={search}
        state={state}
        onStateChange={(next) => {
          views.setQuery({ filters: next.filters, sorting: next.sorting, search: next.search ?? "" });
          setOwn({ pagination: next.pagination, selection: next.selection });
        }}
        rowOpen="click"
        onRowOpen={(order) => openFrom(order.id)}
      />
    ),
    board: (
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        {searchRow}
        <div className="min-h-0 flex-1">
          <Kanban
            aria-label="Work orders by stage"
            columns={STAGES.map((stage): KanbanColumn => ({ id: stage.id, title: stage.label, tone: stage.tone }))}
            cards={matched.map((order) => ({ ...order, columnId: order.stage }))}
            onCardMove={(move) => update(move.cardId, { stage: move.to as Stage })}
            renderCard={(order) => (
              <KanbanCard
                title={
                  <button type="button" className="text-start hover:underline" onClick={() => openFrom(order.id)}>
                    {order.title}
                  </button>
                }
                meta={
                  <>
                    {order.id} · <Due order={order} />
                  </>
                }
                badges={<Badge size="sm">{order.site}</Badge>}
              />
            )}
          />
        </div>
      </div>
    ),
    pivot: (
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        {searchRow}
        <PivotGrid
          aria-label="Work orders by site and stage"
          corner="Site"
          rows={SITES.map((site) => ({ id: site, label: site }))}
          columns={STAGES.map((stage) => ({ id: stage.id, label: stage.label }))}
          cell={(site, stage) => {
            const count = counts.get(site, stage);
            return { content: count || "–", label: count === 1 ? "1 work order" : `${count} work orders`, weight: count / counts.max, empty: count === 0 };
          }}
          rowTotal={(site) => counts.row(site)}
          columnTotal={(stage) => counts.column(stage)}
          grandTotal={counts.total}
          onActivate={(site, stage) => {
            // A cell narrows the view to its site and stage and shows those rows.
            const narrowed = views.query.filters.filter((filter) => filter.id !== "site" && filter.id !== "stage");
            views.setQuery({
              filters: [...narrowed, { id: "site", value: { op: "in", values: [site] } }, { id: "stage", value: { op: "in", values: [stage] } }],
            });
            views.setLens("table");
          }}
        />
      </div>
    ),
  };

  return (
    <div className="@container/screen flex h-full min-h-0 flex-col gap-panels p-gutter">
      <ViewTabs
        aria-label="Work order views"
        views={views.views}
        selectedId={views.selected.id}
        onSelectedIdChange={(id) => {
          views.select(id);
          setOpenId(null);
          setOwn((current) => ({ ...current, pagination: { ...current.pagination, pageIndex: 0 } }));
        }}
        onSave={views.save}
        onSaveAs={views.saveAs}
        onReset={views.reset}
        onRemove={views.remove}
        end={lensSwitch}
      />
      <div className="grid min-h-0 flex-1 gap-panels @5xl/screen:grid-cols-3">
        <Panel className={open ? "hidden min-h-0 @5xl/screen:col-span-2 @5xl/screen:flex" : "min-h-0 @5xl/screen:col-span-3"} aria-label={`${views.selected.label} work orders`}>
          <PanelBody className="flex min-h-0 flex-col">{lenses[views.lens ?? "table"]}</PanelBody>
        </Panel>
        {open ? (
          <RecordPane
            ref={pane}
            className="min-h-0"
            aria-label="Work order"
            title={open.title}
            description={`${open.id} · ${open.site}`}
            stepper={stepper}
            onClose={close}
            actions={actions(open)}
          >
            <div className="flex flex-col gap-section">
              <p className="max-w-measure">{open.summary}</p>
              <FactList
                facts={[
                  { label: "Stage", value: <Badge tone={STAGE[open.stage].tone}>{STAGE[open.stage].label}</Badge> },
                  { label: "Due", value: <Due order={open} /> },
                  { label: "Assignee", value: open.assignee || "Unassigned" },
                  { label: "Site", value: open.site },
                ]}
              />
            </div>
          </RecordPane>
        ) : null}
      </div>
    </div>
  );
}
