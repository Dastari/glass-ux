import { NarrowDemo as CompactTableDemo } from "./data-table-filters.section.js";
import { SwipeCardsDemo } from "./data-table-swipe.demo.js";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DemoScope } from "../demo-scope.js";
import {
  ContainerLab,
  Example,
  Rules,
  SectionPage,
  Specimen,
  TokenTable,
} from "../kit.js";
import {
  IconCheck,
  IconFileDocument,
  IconGrid,
  IconList,
  IconOperatingSystem,
  IconOrganisation,
  IconRefresh,
  IconServer,
  IconShield,
  IconSoftware,
  IconTrash,
  IconWindows,
} from "../../icons/generated/icons.js";
import { defineActions } from "../../ui/actions/index.js";
import { Badge } from "../../ui/badge/index.js";
import { Button, ButtonGroup } from "../../ui/button/index.js";
import { FloatingSearch } from "../../ui/input/index.js";
import { Segmented, type SegmentedOption } from "../../ui/segmented/index.js";
import { Switch } from "../../ui/switch/index.js";
import { Skeleton } from "../../ui/skeleton/index.js";
import { FileDrop, formatBytes } from "../../ui/file-drop/index.js";
import { SCENE_IMAGES } from "../fixtures/scenes.js";
import {
  createDataTableColumns,
  DataTable,
  filters,
  filterTreeRows,
  IdentityCell,
  localPage,
  moveRow,
  NumericCell,
  RelativeTime,
  SparklineCell,
  StatusBadge,
  TextCell,
  searchRows,
  shownFor,
  useTableUrlState,
  type DataTableCard,
  type DataTableColumnGroup,
  type DataTableDensity,
  type DataTableFooterRow,
  type DataTableGroup,
  type DataTableHeaderRotate,
  type DataTableRowMove,
  type DataTableSearch,
  type DataTableState,
  type DataTableTree,
  useDataTableSearch,
} from "../../ui/data-table/index.js";
import type { Domain } from "../../ui/sparkline/index.js";
import {
  endpointColumns,
  useEndpointRowActions,
} from "./data-table.columns.js";
import { DeviceGallery } from "./devices.fixtures.js";
import {
  createEndpointServer,
  FOLDER_CHILDREN,
  FOLDERS,
  ORDERS,
  SORTABLE_COLUMNS,
  type Endpoint,
  type EndpointPage,
  type EndpointQuery,
  type EndpointServer,
  type Folder,
  type Order,
} from "./data-table.fixtures.js";

/* One "server" for the whole section, so live ticks show up in every table. */
const server = createEndpointServer();
const getRowId = (endpoint: Endpoint) => endpoint.id;
const PAGE_SIZES = [25, 50, 100] as const;
const NOUN = { one: "endpoint", other: "endpoints" };
const NO_ROWS: Endpoint[] = [];
const PERCENT: Domain = [0, 100];

type Simulate = "data" | "loading" | "empty" | "error";

/**
 * The toolbar search (R16.8): the fields the mock server's `search` matches. With the optional
 * graphql-orm adapter this is an `Or` of `Contains` on each (`toWhere(…, { search })`).
 */
const ENDPOINT_SEARCH: DataTableSearch<Endpoint> = {
  fields: [
    { field: "Name", value: (endpoint) => endpoint.name },
    { field: "User", value: (endpoint) => endpoint.user },
    { field: "Organisation", value: (endpoint) => endpoint.organisation },
    { field: "Ip", value: (endpoint) => endpoint.ip },
    { field: "Model", value: (endpoint) => endpoint.model },
  ],
  placeholder: "Search name, user, IP, model",
};

/** Query the mock server like a Query-backed view: first load, refetches, stale-while-revalidate. */
function useEndpointPage(
  source: EndpointServer,
  query: EndpointQuery,
  { latency = true, token = 0 } = {},
) {
  const key = JSON.stringify(query);
  const [result, setResult] = useState<{
    key: string;
    token: number;
    page: EndpointPage;
    at: number;
  } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void source
      .query(JSON.parse(key) as EndpointQuery, { latency })
      .then((page) => {
        if (!cancelled) setResult({ key, token, page, at: Date.now() });
      });
    return () => {
      cancelled = true;
    };
  }, [source, key, latency, token]);
  const pending = !result || result.key !== key || result.token !== token;
  return { page: result?.page ?? null, pending, updatedAt: result?.at };
}

function describeRequest(query: EndpointQuery) {
  const sort = query.sorting.length
    ? query.sorting.map((s) => `${s.id} ${s.desc ? "desc" : "asc"}`).join(", ")
    : "none";
  return `sort ${sort} · page ${query.pageIndex + 1} · ${query.pageSize} per page${query.search ? ` · search "${query.search}"` : ""}`;
}

function Toggle({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      size="sm"
      variant={pressed ? "soft" : "ghost"}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

/* Fictional inventory: editing, export and persistent column ordering share one specimen. */
interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  status: string;
  due: string;
  active: boolean;
}
const inventoryColumn = createDataTableColumns<InventoryItem>();
const inventoryColumns = inventoryColumn.columns([
  inventoryColumn.accessor("name", {
    header: "Item",
    pin: true,
    width: 15,
    cardRole: "title",
    edit: { kind: "text" },
  }),
  inventoryColumn.accessor("quantity", {
    header: "Quantity",
    width: 8,
    priority: 1,
    edit: {
      kind: "number",
      validate: (value) =>
        value >= 0 ? null : "Quantity must be zero or more",
    },
  }),
  inventoryColumn.accessor("status", {
    header: "Status",
    width: 9,
    priority: 1,
    edit: {
      kind: "select",
      options: [
        { value: "ready", label: "Ready" },
        { value: "ordered", label: "Ordered" },
        { value: "held", label: "Held" },
      ],
    },
  }),
  inventoryColumn.accessor("due", {
    header: "Due date",
    width: 10,
    priority: 1,
    edit: { kind: "date" },
  }),
  inventoryColumn.accessor("active", {
    header: "Active",
    width: 7,
    priority: 1,
    edit: { kind: "switch", format: (value) => (value ? "Yes" : "No") },
    cell: (context) => (context.getValue() ? "Yes" : "No"),
  }),
]);
const inventoryRows: InventoryItem[] = [
  {
    id: "i1",
    name: "Cedar sensor",
    quantity: 12,
    status: "ready",
    due: "2026-11-01",
    active: true,
  },
  {
    id: "i2",
    name: "Birch relay",
    quantity: 4,
    status: "ordered",
    due: "2026-11-12",
    active: false,
  },
  {
    id: "i3",
    name: "Locked sample",
    quantity: 1,
    status: "held",
    due: "2026-12-01",
    active: true,
  },
];
function InventoryDemo() {
  const [rows, setRows] = useState(inventoryRows);
  const [rtl, setRtl] = useState(false);
  const [density, setDensity] = useState<DataTableDensity>("comfortable");
  return (
    <div className="dt-demo">
      <div className="dt-demo-controls">
        <Toggle pressed={rtl} onClick={() => setRtl((value) => !value)}>
          Right to left
        </Toggle>
        <Toggle
          pressed={density === "compact"}
          onClick={() =>
            setDensity((value) =>
              value === "compact" ? "comfortable" : "compact",
            )
          }
        >
          Compact inventory
        </Toggle>
      </div>
      <div
        className="dt-demo-frame"
        data-testid="dt-inventory"
        dir={rtl ? "rtl" : "ltr"}
      >
        <DataTable
          id="gallery-inventory"
          label="Inventory"
          rows={rows}
          columns={inventoryColumns}
          getRowId={(row) => row.id}
          getRowLabel={(row) => row.name}
          density={density}
          export={{ filename: "inventory.csv", bom: true }}
          onCellEdit={async (change) => {
            await new Promise((resolve) => setTimeout(resolve, 650));
            if (change.rowId === "i3")
              throw new Error("This sample is locked; the value was restored");
            setRows((current) =>
              current.map((row) =>
                row.id === change.rowId
                  ? { ...row, [change.columnId]: change.value }
                  : row,
              ),
            );
          }}
        />
      </div>
    </div>
  );
}

/* ── The Endpoints table: URL state, mock server, live ticker, every state ─────────── */
function EndpointsDemo() {
  const rowActions = useEndpointRowActions();
  const url = useTableUrlState({
    prefix: "ep",
    sortable: SORTABLE_COLUMNS,
    pageSizes: PAGE_SIZES,
    defaultPageSize: 25,
    defaultSorting: [{ id: "name", desc: false }],
  });
  const [simulate, setSimulate] = useState<Simulate>("data");
  const [live, setLive] = useState(false);
  const [density, setDensity] = useState<DataTableDensity | undefined>(
    undefined,
  );
  // Each refetch bumps the token; live ticks refetch silently (no refetch line).
  const [refetch, setRefetch] = useState({ token: 0, silent: false });
  const [opened, setOpened] = useState<string | null>(null);
  const [rowOpen, setRowOpen] = useState<"double-click" | "click">(
    "double-click",
  );

  const query = useMemo<EndpointQuery>(
    () => ({
      sorting: url.state.sorting,
      pageIndex: url.state.pagination.pageIndex,
      pageSize: url.state.pagination.pageSize,
      search: url.state.search || undefined,
    }),
    [url.state],
  );
  const { page, pending, updatedAt } = useEndpointPage(server, query, {
    token: refetch.token,
  });
  const rows = useMemo(
    () => (simulate === "data" && page ? page.rows : NO_ROWS),
    [simulate, page],
  );
  const silent = refetch.silent;

  // Live updates: a tick on the server (on the rows in view), then a silent refetch.
  const visible = useRef<string[]>([]);
  useEffect(() => {
    visible.current = rows.map((row) => row.id);
  }, [rows]);
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => {
      server.tick({ prefer: visible.current });
      setRefetch((value) => ({ token: value.token + 1, silent: true }));
    }, 2500);
    return () => clearInterval(timer);
  }, [live]);
  const state: Partial<DataTableState> = url.state;
  const loading = simulate === "loading" || (simulate === "data" && !page);

  return (
    <div className="dt-demo">
      <div className="dt-demo-controls" role="group" aria-label="Simulate">
        <ButtonGroup
          className="glass-control dt-demo-group"
          role="group"
          aria-label="State"
        >
          {(["data", "loading", "empty", "error"] as const).map((value) => (
            <Toggle
              key={value}
              pressed={simulate === value}
              onClick={() => setSimulate(value)}
            >
              {value === "data"
                ? "Loaded"
                : value === "loading"
                  ? "Loading"
                  : value === "empty"
                    ? "Empty"
                    : "Error"}
            </Toggle>
          ))}
        </ButtonGroup>
        <ButtonGroup
          className="glass-control dt-demo-group"
          role="group"
          aria-label="Table density"
        >
          {(["comfortable", "compact"] as const).map((value) => (
            <Toggle
              key={value}
              pressed={(density ?? "comfortable") === value}
              onClick={() => setDensity(value)}
            >
              {value === "comfortable" ? "Comfortable" : "Compact"}
            </Toggle>
          ))}
        </ButtonGroup>
        <ButtonGroup
          className="glass-control dt-demo-group"
          role="group"
          aria-label="Open a row on"
        >
          {(["double-click", "click"] as const).map((value) => (
            <Toggle
              key={value}
              pressed={rowOpen === value}
              onClick={() => setRowOpen(value)}
            >
              {value === "click" ? "Open on click" : "Open on double-click"}
            </Toggle>
          ))}
        </ButtonGroup>
        <ButtonGroup className="glass-control dt-demo-group">
          <Toggle pressed={live} onClick={() => setLive((value) => !value)}>
            Live updates
          </Toggle>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              server.tick({
                enrol: "always",
                prefer: rows.map((row) => row.id),
              });
              setRefetch((value) => ({ token: value.token + 1, silent: true }));
            }}
          >
            Tick once
          </Button>
        </ButtonGroup>
        <output className="dt-demo-request" data-testid="dt-request">
          {describeRequest(query)}
          {opened ? ` · ran Open on ${opened}` : ""}
        </output>
      </div>
      <div className="dt-demo-frame" data-testid="dt-main">
        <DataTable<Endpoint>
          id="gallery-endpoints"
          label="Endpoints"
          rows={rows}
          rowCount={
            simulate === "data"
              ? page?.rowCount
              : simulate === "empty"
                ? 0
                : undefined
          }
          columns={endpointColumns}
          getRowId={getRowId}
          state={state}
          onStateChange={url.onStateChange}
          pageSizes={PAGE_SIZES}
          search={ENDPOINT_SEARCH}
          loading={loading}
          refetching={
            simulate === "data" && Boolean(page) && pending && !silent
          }
          error={
            simulate === "error"
              ? "Endpoints did not load: the Glass UX API did not respond."
              : undefined
          }
          onRetry={() => setSimulate("data")}
          emptyMessage="No endpoints enrolled"
          emptyIcon={<IconServer />}
          actions={rowActions}
          onRowOpen={(endpoint) => setOpened(endpoint.name)}
          rowOpen={rowOpen}
          getRowLabel={(endpoint) => endpoint.name}
          density={density}
          onDensityChange={setDensity}
          live={live || silent}
          updatedAt={simulate === "data" ? updatedAt : undefined}
          noun={NOUN}
          toolbar={
            <Button
              size="sm"
              icon={<IconRefresh />}
              onClick={() =>
                setRefetch((value) => ({
                  token: value.token + 1,
                  silent: false,
                }))
              }
            >
              Refresh
            </Button>
          }
        />
      </div>
    </div>
  );
}

/* ── A plain table on local state, used in the frames ─────────────────────────────── */
function FrameTable({
  id,
  pageSize = 25,
  label,
}: {
  id: string;
  pageSize?: number;
  label?: string;
}) {
  const scope = useContext(DemoScope);
  const [state, setState] = useState<DataTableState>({
    sorting: [{ id: "lastSeen", desc: true }],
    filters: [],
    pagination: { pageIndex: 0, pageSize },
    selection: {},
  });
  const query = useMemo<EndpointQuery>(
    () => ({
      sorting: state.sorting,
      pageIndex: state.pagination.pageIndex,
      pageSize: state.pagination.pageSize,
      search: state.search || undefined,
    }),
    [state.sorting, state.pagination, state.search],
  );
  const { page, pending, updatedAt } = useEndpointPage(server, query, {
    latency: false,
  });
  const rowActions = useEndpointRowActions();
  return (
    <DataTable<Endpoint>
      id={id}
      label={["Endpoints preview", scope, label].filter(Boolean).join(": ")}
      rows={page?.rows ?? []}
      rowCount={page?.rowCount}
      columns={endpointColumns}
      getRowId={getRowId}
      state={state}
      onStateChange={setState}
      search={ENDPOINT_SEARCH}
      loading={!page}
      refetching={Boolean(page) && pending}
      actions={rowActions}
      getRowLabel={(endpoint) => endpoint.name}
      updatedAt={updatedAt}
      noun={NOUN}
    />
  );
}

/** Frame widths in rem: wide (priority folding) down to cards. */
const WIDTHS = [
  { label: "Fill", rem: null },
  { label: "Wide", rem: 64 },
  { label: "Medium", rem: 48 },
  { label: "Narrow", rem: 38 },
  { label: "Cards", rem: 30 },
] as const;

function ResponsiveDemo() {
  const [width, setWidth] = useState<number | null>(64);
  const frame = useRef<HTMLDivElement>(null);
  const choose = useCallback((rem: number | null) => {
    setWidth(rem);
    // The frame is user-resizable too; a preset replaces any manual size.
    frame.current?.style.removeProperty("width");
  }, []);
  return (
    <div className="dt-demo">
      <ButtonGroup
        className="glass-control dt-demo-group"
        role="group"
        aria-label="Frame width"
      >
        {WIDTHS.map((option) => (
          <Toggle
            key={option.label}
            pressed={width === option.rem}
            onClick={() => choose(option.rem)}
          >
            {option.label}
          </Toggle>
        ))}
      </ButtonGroup>
      <div
        ref={frame}
        className="gallery-lab-frame dt-demo-resizable"
        data-lab-frame="responsive"
        data-resizable=""
        data-testid="dt-responsive"
        style={{ width: width === null ? "100%" : `${width}rem` }}
      >
        <FrameTable id="gallery-endpoints-responsive" />
      </div>
    </div>
  );
}

/* ── Grouped rows: endpoints by operating system, each group paged on its own ──────── */
const GROUP_PAGE = 10;
function GroupedDemo() {
  const [state, setState] = useState<DataTableState>({
    sorting: [{ id: "name", desc: false }],
    filters: [],
    pagination: { pageIndex: 0, pageSize: 25 },
    selection: {},
    groups: { collapsed: ["macOS"], shown: {} },
  });
  // The "server": every endpoint once, sorted; it answers a count per group and each group's first rows.
  const query = useMemo<EndpointQuery>(
    () => ({ sorting: state.sorting, pageIndex: 0, pageSize: 5000 }),
    [state.sorting],
  );
  const { page } = useEndpointPage(server, query, { latency: false });
  // The search narrows every group, and each count is the server's under the same query.
  const all = useMemo(
    () => searchRows(page?.rows ?? NO_ROWS, state.search, ENDPOINT_SEARCH),
    [page, state.search],
  );
  const groups = useMemo<DataTableGroup[]>(() => {
    const counts = new Map<string, number>();
    const online = new Map<string, number>();
    for (const endpoint of all) {
      counts.set(endpoint.os, (counts.get(endpoint.os) ?? 0) + 1);
      if (endpoint.status === "online") online.set(endpoint.os, (online.get(endpoint.os) ?? 0) + 1);
    }
    return [...counts.entries()]
      .toSorted((a, b) => b[1] - a[1])
      .map(([os, count]) => ({
        id: os,
        label: os,
        count,
        detail: `${online.get(os) ?? 0} online`,
        icon: /windows/i.test(os) ? <IconWindows /> : <IconOperatingSystem />,
      }));
  }, [all]);
  const rows = useMemo(() => {
    const groupState = state.groups ?? { collapsed: [], shown: {} };
    return groups.flatMap((group) =>
      groupState.collapsed.includes(group.id)
        ? []
        : all
            .filter((endpoint) => endpoint.os === group.id)
            .slice(0, shownFor(groupState, group.id, GROUP_PAGE)),
    );
  }, [all, groups, state.groups]);
  const rowActions = useEndpointRowActions();
  return (
    <div className="gallery-lab-frame dt-demo-grouped" data-testid="dt-grouped">
      <DataTable<Endpoint>
        id="gallery-endpoints-grouped"
        label="Endpoints by operating system"
        rows={rows}
        columns={endpointColumns}
        getRowId={getRowId}
        state={state}
        onStateChange={setState}
        loading={!page}
        search={ENDPOINT_SEARCH}
        grouping={{
          groupOf: (endpoint) => endpoint.os,
          groups,
          pageSize: GROUP_PAGE,
        }}
        actions={rowActions}
        getRowLabel={(endpoint) => endpoint.name}
        noun={NOUN}
      />
    </div>
  );
}

/* ── Infinite loading: offset batches appended as the reader scrolls ───────────────── */
const BATCH = 50;
const listServer = createEndpointServer();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * A growing list, as Apollo's `fetchMore` with a merging field policy (or TanStack Query's
 * `useInfiniteQuery`) keeps one: the first batch for each query, then each next offset
 * appended. The previous query's rows stay until the new first batch arrives.
 */
function useEndpointList(
  sorting: DataTableState["sorting"],
  search: string | undefined,
  failNext: { current: boolean },
) {
  const key = JSON.stringify([sorting, search ?? ""]);
  const [list, setList] = useState<{
    key: string;
    rows: Endpoint[];
    rowCount: number;
  } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const [order, query] = JSON.parse(key) as [
      DataTableState["sorting"],
      string,
    ];
    void listServer
      .query({ sorting: order, search: query, pageIndex: 0, pageSize: BATCH })
      .then((page) => {
        if (!cancelled)
          setList({ key, rows: page.rows, rowCount: page.rowCount });
      });
    return () => {
      cancelled = true;
    };
  }, [key]);
  const current = list?.key === key ? list : null;
  const loadMore = async () => {
    if (!current) return;
    setLoadingMore(true);
    try {
      if (failNext.current) {
        failNext.current = false;
        await wait(400);
        throw new Error("The endpoint service did not answer");
      }
      const page = await listServer.query({
        sorting,
        search,
        pageIndex: current.rows.length / BATCH,
        pageSize: BATCH,
      });
      setList((value) =>
        value?.key === key
          ? {
              ...value,
              rows: [...value.rows, ...page.rows],
              rowCount: page.rowCount,
            }
          : value,
      );
    } finally {
      setLoadingMore(false);
    }
  };
  return {
    rows: list?.rows ?? NO_ROWS,
    rowCount: list?.rowCount,
    pending: !current,
    hasMore: current ? current.rows.length < current.rowCount : false,
    loadingMore,
    loadMore,
  };
}

function InfiniteDemo() {
  const [state, setState] = useState<DataTableState>({
    sorting: [{ id: "lastSeen", desc: true }],
    filters: [],
    pagination: { pageIndex: 0, pageSize: BATCH },
    selection: {},
  });
  const failNext = useRef(false);
  const [failArmed, setFailArmed] = useState(false);
  const list = useEndpointList(state.sorting, state.search, failNext);
  const rowActions = useEndpointRowActions();
  return (
    <div
      className="gallery-lab-frame dt-demo-infinite"
      data-testid="dt-infinite"
    >
      <DataTable<Endpoint>
        id="gallery-endpoints-infinite"
        label="Endpoints, loaded as you scroll"
        rows={list.rows}
        rowCount={list.rowCount}
        columns={endpointColumns}
        getRowId={getRowId}
        state={state}
        onStateChange={setState}
        loading={list.rows.length === 0 && list.pending}
        refetching={list.rows.length > 0 && list.pending}
        search={ENDPOINT_SEARCH}
        infinite={{
          hasMore: list.hasMore,
          loadingMore: list.loadingMore,
          onLoadMore: () => {
            setFailArmed(false);
            return list.loadMore();
          },
        }}
        toolbar={
          <Button
            size="sm"
            variant={failArmed ? "primary" : "secondary"}
            aria-pressed={failArmed}
            onClick={() => {
              failNext.current = !failArmed;
              setFailArmed(!failArmed);
            }}
          >
            Fail next batch
          </Button>
        }
        actions={rowActions}
        getRowLabel={(endpoint) => endpoint.name}
        noun={NOUN}
      />
    </div>
  );
}

/* ── Reorderable rows: a job queue the host owns, saved locally or on a mock server ───── */
interface QueueJob {
  id: string;
  title: string;
  team: string;
  /** Controlled view state, including loading, empty and error states. */
  state: "running" | "queued" | "held";
  minutes: number;
}
const QUEUE: QueueJob[] = [
  {
    id: "q1",
    title: "Rebuild search index",
    team: "Platform",
    state: "running",
    minutes: 18,
  },
  {
    id: "q2",
    title: "Rotate TLS certificates",
    team: "Security",
    state: "queued",
    minutes: 6,
  },
  {
    id: "q3",
    title: "Archive March audit logs",
    team: "Compliance",
    state: "queued",
    minutes: 25,
  },
  {
    id: "q4",
    title: "Resize thumbnail cache",
    team: "Media",
    state: "queued",
    minutes: 12,
  },
  {
    id: "q5",
    title: "Sync partner catalogue",
    team: "Commerce",
    state: "held",
    minutes: 9,
  },
  {
    id: "q6",
    title: "Recalculate usage invoices",
    team: "Billing",
    state: "queued",
    minutes: 31,
  },
  {
    id: "q7",
    title: "Vacuum analytics tables",
    team: "Data",
    state: "queued",
    minutes: 14,
  },
  {
    id: "q8",
    title: "Refresh map tiles",
    team: "Maps",
    state: "queued",
    minutes: 22,
  },
];
const TASKS = [
  "Reindex",
  "Backfill",
  "Compact",
  "Export",
  "Verify",
  "Snapshot",
  "Prune",
  "Replay",
];
const AREAS = [
  "orders",
  "sessions",
  "invoices",
  "events",
  "assets",
  "contacts",
  "tickets",
  "metrics",
];
const TEAMS = ["Platform", "Data", "Billing", "Media", "Security", "Commerce"];
const LONG_QUEUE: QueueJob[] = Array.from({ length: 400 }, (_, index) => ({
  id: `l${index + 1}`,
  title: `${TASKS[index % TASKS.length]} ${AREAS[(index * 3) % AREAS.length]} shard ${index + 1}`,
  team: TEAMS[(index * 5) % TEAMS.length]!,
  state: index === 0 ? "running" : index % 11 === 4 ? "held" : "queued",
  minutes: 4 + ((index * 7) % 37),
}));
const STATE_LABEL = {
  running: "Running",
  queued: "Queued",
  held: "Held",
} as const;
const STATE_TONE = {
  running: "info",
  queued: "neutral",
  held: "warning",
} as const;
const queueCol = createDataTableColumns<QueueJob & { position: number }>();
const queueColumns = queueCol.columns([
  queueCol.accessor("position", {
    header: "#",
    width: 3.5,
    minWidth: 3,
    align: "end",
    priority: 1,
    cardRole: "meta",
    flash: false,
    cell: ({ getValue }) => <NumericCell value={getValue()} />,
  }),
  queueCol.accessor("title", {
    header: "Job",
    pin: true,
    width: 16,
    cardRole: "title",
  }),
  queueCol.accessor("team", {
    header: "Team",
    priority: 2,
    width: 9,
    cardRole: "subtitle",
  }),
  queueCol.accessor("state", {
    header: "State",
    priority: 2,
    width: 7,
    cardRole: "status",
    skeleton: "badge",
    cell: ({ getValue }) => (
      <Badge tone={STATE_TONE[getValue()]} marker="dot" size="sm">
        {STATE_LABEL[getValue()]}
      </Badge>
    ),
  }),
  queueCol.accessor("minutes", {
    header: "Estimate",
    priority: 3,
    width: 7,
    align: "end",
    sortable: true,
    cardRole: "meta",
    cell: ({ getValue }) => <NumericCell value={getValue()} unit="min" />,
  }),
]);
type Saving = "local" | "server" | "fail";
const SAVE_LATENCY = 600;

function ReorderDemo() {
  const [long, setLong] = useState(false);
  const [queue, setQueue] = useState<QueueJob[]>(QUEUE);
  const [saving, setSaving] = useState<Saving>("server");
  const [cards, setCards] = useState(false);
  const [sorting, setSorting] = useState<DataTableState["sorting"]>([]);
  const [last, setLast] = useState("No moves yet");
  const rows = useMemo(() => {
    const positioned = queue.map((job, index) => ({
      ...job,
      position: index + 1,
    }));
    const sort = sorting[0];
    return sort
      ? positioned.toSorted(
          (a, b) => (a.minutes - b.minutes) * (sort.desc ? -1 : 1),
        )
      : positioned;
  }, [queue, sorting]);
  const describe = (move: DataTableRowMove<QueueJob>) => {
    const after = move.previousId
      ? queue.find((job) => job.id === move.previousId)?.title
      : null;
    return `${move.row.title}: ${move.from + 1} → ${move.to + 1}${after ? `, after ${after}` : ", first"}`;
  };
  return (
    <div className="dt-demo">
      <div
        className="dt-demo-controls"
        role="group"
        aria-label="Reorder options"
      >
        <ButtonGroup
          className="glass-control dt-demo-group"
          role="group"
          aria-label="Saving"
        >
          {(["local", "server", "fail"] as const).map((value) => (
            <Toggle
              key={value}
              pressed={saving === value}
              onClick={() => setSaving(value)}
            >
              {value === "local"
                ? "Local"
                : value === "server"
                  ? "Server"
                  : "Server fails"}
            </Toggle>
          ))}
        </ButtonGroup>
        <ButtonGroup
          className="glass-control dt-demo-group"
          role="group"
          aria-label="Layout"
        >
          <Toggle pressed={!cards} onClick={() => setCards(false)}>
            Table
          </Toggle>
          <Toggle pressed={cards} onClick={() => setCards(true)}>
            Cards
          </Toggle>
        </ButtonGroup>
        <ButtonGroup
          className="glass-control dt-demo-group"
          role="group"
          aria-label="Queue length"
        >
          {([false, true] as const).map((value) => (
            <Toggle
              key={String(value)}
              pressed={long === value}
              onClick={() => {
                setLong(value);
                setQueue(value ? LONG_QUEUE : QUEUE);
              }}
            >
              {value ? "400 jobs" : "8 jobs"}
            </Toggle>
          ))}
        </ButtonGroup>
        <output className="dt-demo-request" data-testid="dt-reorder-last">
          {last}
        </output>
      </div>
      <div
        className="gallery-lab-frame dt-demo-reorder"
        data-testid="dt-reorder"
        data-cards={cards ? "" : undefined}
      >
        <DataTable<QueueJob & { position: number }>
          id="gallery-queue-reorder"
          label="Job queue"
          rows={rows}
          rowCount={rows.length}
          columns={queueColumns}
          getRowId={(job) => job.id}
          getRowLabel={(job) => job.title}
          state={{ sorting }}
          onStateChange={(next, change) => {
            if (change === "sorting") setSorting(next.sorting);
          }}
          pageSizes={[500]}
          noun={{ one: "job", other: "jobs" }}
          reorder={{
            canReorder: (job) => job.state !== "running",
            lockedReason: () => "Running jobs keep their place",
            onReorder: (move) => {
              const apply = () =>
                setQueue((current) => moveRow(current, move.from, move.to));
              if (saving === "local") {
                apply();
                setLast(describe(move));
                return;
              }
              setLast(`Saving ${move.row.title}…`);
              return new Promise<void>((resolve, reject) =>
                window.setTimeout(() => {
                  if (saving === "fail") {
                    setLast(`${move.row.title}: not saved`);
                    reject(new Error("The queue service did not respond."));
                    return;
                  }
                  apply();
                  setLast(describe(move));
                  resolve();
                }, SAVE_LATENCY),
              );
            },
          }}
        />
      </div>
    </div>
  );
}

const HEIGHTS = [
  { id: "short", label: "Short pane · 13rem: one-line pager", rem: 13 },
  { id: "strip", label: "Strip · 3.5rem: status bar only", rem: 3.5 },
] as const;

/* ── Auto height, not selectable: a second entity proves the table is generic ──────── */
interface Software {
  id: string;
  name: string;
  publisher: string;
  version: string;
  installed: number;
  sizeMb: number;
}
const now = Date.now();
const TWO_MINUTES_AGO = now - 2 * 60_000;
const SOFTWARE: Software[] = [
  {
    id: "s1",
    name: "Google Chrome",
    publisher: "Google LLC",
    version: "129.0.6668.90",
    installed: now - 3 * 86_400_000,
    sizeMb: 512,
  },
  {
    id: "s2",
    name: "Microsoft 365 Apps for business",
    publisher: "Microsoft Corporation",
    version: "16.0.18129",
    installed: now - 40 * 86_400_000,
    sizeMb: 3_820,
  },
  {
    id: "s3",
    name: "Glass UX Agent",
    publisher: "Orbit Workspace",
    version: "6.8.0",
    installed: now - 2 * 3_600_000,
    sizeMb: 48,
  },
  {
    id: "s4",
    name: "Adobe Acrobat Reader",
    publisher: "Adobe Inc.",
    version: "24.003.20112",
    installed: now - 12 * 86_400_000,
    sizeMb: 640,
  },
  {
    id: "s5",
    name: "Zoom Workplace",
    publisher: "Zoom Video Communications",
    version: "6.2.5",
    installed: now - 7 * 86_400_000,
    sizeMb: 290,
  },
];
const SOFTWARE_SEARCH: DataTableSearch<Software> = {
  fields: [
    { field: "Name", value: (row) => row.name },
    { field: "Publisher", value: (row) => row.publisher },
  ],
};
const softwareCol = createDataTableColumns<Software>();
const softwareColumns = softwareCol.columns([
  softwareCol.accessor("name", {
    header: "Name",
    pin: true,
    width: 16,
    cardRole: "title",
    skeleton: "identity",
    cell: ({ row }) => (
      <IdentityCell
        title={row.original.name}
        subtitle={row.original.publisher}
        icon={<IconSoftware />}
      />
    ),
  }),
  softwareCol.accessor("version", {
    header: "Version",
    priority: 2,
    width: 9,
    cell: ({ getValue }) => <TextCell identifier>{getValue()}</TextCell>,
  }),
  softwareCol.accessor("installed", {
    header: "Installed",
    priority: 2,
    width: 8,
    skeleton: "time",
    cell: ({ getValue }) => <RelativeTime value={getValue()} />,
  }),
  softwareCol.accessor("sizeMb", {
    header: "Size",
    priority: 3,
    width: 6.5,
    align: "end",
    cell: ({ getValue }) => <NumericCell value={getValue()} unit="MB" />,
  }),
]);

interface MatrixPerson {
  id: string;
  name: string;
  team: "operations" | "engineering" | "field" | "finance";
  teamLabel: string;
  skills: Readonly<Record<string, boolean>>;
}

const MATRIX_COLUMN_GROUPS: readonly DataTableColumnGroup[] = [
  { id: "safety", label: "Safety & Licences" },
  { id: "operations", label: "Finance & Operations" },
  { id: "delivery", label: "Site & Delivery" },
];

const MATRIX_SKILLS = [
  { id: "whiteCard", label: "White card", group: "safety", cardBacked: true },
  { id: "firstAid", label: "First aid", group: "safety", cardBacked: true },
  { id: "workingAtHeights", label: "Working at heights", group: "safety", cardBacked: true },
  { id: "forklift", label: "Forklift license", group: "safety", cardBacked: true },
  { id: "ewp", label: "EWP license", group: "safety", cardBacked: true },
  { id: "cpr", label: "CPR (Annual)", group: "safety", cardBacked: true },
  { id: "confinedSpace", label: "Confined space", group: "safety", cardBacked: false },
  { id: "cadDrafting", label: "CAD drafting", group: "operations", cardBacked: false },
  { id: "costEstimating", label: "Cost estimating", group: "operations", cardBacked: false },
  { id: "internalAudit", label: "Internal audit", group: "operations", cardBacked: false },
  { id: "invoicing", label: "Invoicing", group: "operations", cardBacked: false },
  { id: "payroll", label: "Payroll", group: "operations", cardBacked: false },
  { id: "purchasing", label: "Purchasing", group: "operations", cardBacked: false },
  { id: "materialLogistics", label: "Material logistics", group: "operations", cardBacked: false },
  { id: "commercialBuild", label: "Commercial build", group: "delivery", cardBacked: false },
  { id: "residentialBuild", label: "Residential build", group: "delivery", cardBacked: false },
  { id: "sitePermits", label: "Site permits", group: "delivery", cardBacked: false },
  { id: "safetyInduction", label: "Safety induction", group: "delivery", cardBacked: false },
] as const;

const MATRIX_GROUPS: readonly DataTableGroup[] = [
  { id: "operations", label: "Operations", count: 4 },
  { id: "engineering", label: "Engineering", count: 3 },
  { id: "field", label: "Field Service", count: 3 },
  { id: "finance", label: "Finance", count: 2 },
];

const MATRIX_PEOPLE: readonly MatrixPerson[] = [
  {
    id: "m1",
    name: "Avery Chen",
    team: "operations",
    teamLabel: "Operations",
    skills: {
      whiteCard: true, firstAid: true, workingAtHeights: true, forklift: true,
      ewp: true, cpr: true, costEstimating: true, internalAudit: true,
      purchasing: true, commercialBuild: true, residentialBuild: true,
      sitePermits: true, safetyInduction: true,
    },
  },
  {
    id: "m2",
    name: "Priya Nair",
    team: "operations",
    teamLabel: "Operations",
    skills: {
      whiteCard: true, firstAid: true, cpr: true, costEstimating: true,
      internalAudit: true, invoicing: true, purchasing: true,
      materialLogistics: true, commercialBuild: true, sitePermits: true,
      safetyInduction: true,
    },
  },
  {
    id: "m3",
    name: "Samir Patel",
    team: "operations",
    teamLabel: "Operations",
    skills: {
      whiteCard: true, forklift: true, ewp: true, costEstimating: true,
      purchasing: true, materialLogistics: true, residentialBuild: true,
      sitePermits: true, safetyInduction: true,
    },
  },
  {
    id: "m4",
    name: "Nora Lindqvist",
    team: "operations",
    teamLabel: "Operations",
    skills: {
      whiteCard: true, firstAid: true, cpr: true, internalAudit: true,
      commercialBuild: true, safetyInduction: true,
    },
  },
  {
    id: "m5",
    name: "Theo Vance",
    team: "engineering",
    teamLabel: "Engineering",
    skills: {
      whiteCard: true, workingAtHeights: true, confinedSpace: true,
      cadDrafting: true, costEstimating: true, commercialBuild: true,
      residentialBuild: true, sitePermits: true, safetyInduction: true,
    },
  },
  {
    id: "m6",
    name: "Maya Okafor",
    team: "engineering",
    teamLabel: "Engineering",
    skills: {
      whiteCard: true, firstAid: true, cadDrafting: true, costEstimating: true,
      internalAudit: true, commercialBuild: true, sitePermits: true,
      safetyInduction: true,
    },
  },
  {
    id: "m7",
    name: "Liam Brooks",
    team: "engineering",
    teamLabel: "Engineering",
    skills: {
      whiteCard: true, cadDrafting: true, materialLogistics: true,
      residentialBuild: true, safetyInduction: true,
    },
  },
  {
    id: "m8",
    name: "Hannah Cho",
    team: "field",
    teamLabel: "Field Service",
    skills: {
      whiteCard: true, firstAid: true, workingAtHeights: true, forklift: true,
      ewp: true, cpr: true, confinedSpace: true, materialLogistics: true,
      residentialBuild: true, safetyInduction: true,
    },
  },
  {
    id: "m9",
    name: "David Morales",
    team: "field",
    teamLabel: "Field Service",
    skills: {
      whiteCard: true, firstAid: true, workingAtHeights: true, forklift: true,
      ewp: true, cpr: true, safetyInduction: true,
    },
  },
  {
    id: "m10",
    name: "Chloe Bennett",
    team: "field",
    teamLabel: "Field Service",
    skills: {
      whiteCard: true, workingAtHeights: true, forklift: true,
      confinedSpace: true, materialLogistics: true, safetyInduction: true,
    },
  },
  {
    id: "m11",
    name: "Owen Gallagher",
    team: "finance",
    teamLabel: "Finance",
    skills: {
      whiteCard: true, costEstimating: true, internalAudit: true,
      invoicing: true, payroll: true, purchasing: true, safetyInduction: true,
    },
  },
  {
    id: "m12",
    name: "Zara Al-Mansoor",
    team: "finance",
    teamLabel: "Finance",
    skills: {
      whiteCard: true, internalAudit: true, invoicing: true,
      payroll: true, purchasing: true, safetyInduction: true,
    },
  },
];

const matrixCol = createDataTableColumns<MatrixPerson>();

const ANGLE_OPTIONS: SegmentedOption<string>[] = [
  { value: "0", label: "0°" },
  { value: "-35", label: "-35°" },
  { value: "-45", label: "-45°" },
  { value: "-60", label: "-60°" },
  { value: "-90", label: "-90°" },
  { value: "45", label: "+45°" },
];

const ROTATE_MODE_OPTIONS: SegmentedOption<"rule" | "column">[] = [
  { value: "rule", label: "Rule (width ≤ 4rem)" },
  { value: "column", label: "Per-column" },
];

const MATRIX_SEARCH: DataTableSearch<MatrixPerson> = {
  fields: [
    { field: "Name", value: (person) => person.name },
    { field: "Team", value: (person) => person.teamLabel },
  ],
  placeholder: "Search people",
};

function RotatedMatrixDemo() {
  const [angleValue, setAngleValue] = useState("-45");
  const [rotateMode, setRotateMode] = useState<"rule" | "column">("rule");
  const [lockColumns, setLockColumns] = useState(false);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [state, setState] = useState<DataTableState>({
    sorting: [],
    filters: [],
    search: "",
    pagination: { pageIndex: 0, pageSize: 25 },
    selection: {},
  });

  const angle = Number(angleValue);

  const columns = useMemo(
    () =>
      matrixCol.columns([
        matrixCol.accessor("name", {
          header: "Name",
          pin: true,
          width: 12,
          minWidth: 9,
          sortable: true,
          cardRole: "title",
        }),
        matrixCol.accessor("teamLabel", {
          header: "Team",
          pin: true,
          width: 8.5,
          minWidth: 7,
          cardRole: "subtitle",
        }),
        ...MATRIX_SKILLS.map((skill, index) =>
          matrixCol.accessor((person) => Boolean(person.skills[skill.id]), {
            id: `skill_${skill.id}`,
            header: skill.label,
            group: skill.group,
            width: 3,
            minWidth: 2.75,
            maxWidth: 4.5,
            align: "center",
            grow: false,
            resizable: !lockColumns,
            reorderable: !lockColumns,
            priority: index < 10 ? 2 : index < 14 ? 3 : 4,
            sortable: index === 0,
            ...(skill.cardBacked
              ? {
                  headerIcon: <IconShield />,
                  headerDescription: "Requires a current licence card",
                }
              : {}),
            ...(index > 0
              ? {
                  onHeaderClick: (col) => setSelectedSkill(col.header),
                }
              : {}),
            ...(rotateMode === "column"
              ? {
                  // Per-column example: keep "Site permits" horizontal to show mixing.
                  headerRotate: skill.id === "sitePermits" ? false : angle,
                }
              : {}),
            cell: ({ row }) =>
              row.original.skills[skill.id] ? (
                <Badge
                  tone="success"
                  size="sm"
                  role="img"
                  aria-label={`${skill.label}: certified`}
                  style={{ paddingInline: "var(--space-1)" }}
                >
                  <IconCheck />
                </Badge>
              ) : (
                <span aria-hidden style={{ color: "var(--fg-subtle)" }}>
                  ·
                </span>
              ),
          }),
        ),
      ]),
    [rotateMode, angle, lockColumns],
  );

  const headerRotate: DataTableHeaderRotate | undefined =
    rotateMode === "rule" && angle !== 0
      ? { angle, maxWidth: 4, maxHeight: 9.5 }
      : undefined;

  const filteredRows = useMemo(() => {
    let list = state.search
      ? searchRows(MATRIX_PEOPLE, state.search, MATRIX_SEARCH, columns)
      : [...MATRIX_PEOPLE];
    const sort = state.sorting[0];
    if (sort) {
      const dir = sort.desc ? -1 : 1;
      list = list.toSorted((a, b) => {
        if (sort.id === "name") return a.name.localeCompare(b.name) * dir;
        if (sort.id === "skill_whiteCard") {
          return (
            (Number(Boolean(a.skills.whiteCard)) -
              Number(Boolean(b.skills.whiteCard))) *
            dir
          );
        }
        return 0;
      });
    }
    return list;
  }, [state.search, state.sorting, columns]);

  const footerRows = useMemo<readonly DataTableFooterRow[]>(() => {
    const ticked: Record<string, ReactNode> = { name: "Ticked" };
    const currentCard: Record<string, ReactNode> = { name: "With a current card" };
    for (const skill of MATRIX_SKILLS) {
      const count = filteredRows.filter((person) => Boolean(person.skills[skill.id])).length;
      ticked[`skill_${skill.id}`] = count;
      if (skill.cardBacked) {
        currentCard[`skill_${skill.id}`] = Math.max(0, count - 1);
      }
    }
    return [
      { id: "ticked", label: "Ticked", cells: ticked },
      { id: "current-card", label: "With a current card", cells: currentCard },
    ];
  }, [filteredRows]);

  return (
    <div className="gallery-lab-frame dt-demo-grouped" data-testid="dt-rotated-matrix">
      <DataTable
        id="gallery-skills-matrix"
        label="Skills matrix"
        noun={{ one: "person", other: "people" }}
        rows={filteredRows}
        columns={columns}
        columnGroups={MATRIX_COLUMN_GROUPS}
        hiddenColumns={hiddenColumns}
        onHiddenColumnsChange={setHiddenColumns}
        footerRows={footerRows}
        getRowId={(person) => person.id}
        height="fill"
        selectable={false}
        search={MATRIX_SEARCH}
        headerRotate={headerRotate}
        status={selectedSkill ? `Selected skill: ${selectedSkill}` : undefined}
        state={state}
        onStateChange={(next) => setState(next)}
        grouping={{
          groups: MATRIX_GROUPS,
          groupOf: (person) => person.team,
        }}
        toolbar={
          <>
            <Segmented
              size="sm"
              aria-label="Header rotation angle"
              options={ANGLE_OPTIONS}
              value={angleValue}
              onValueChange={setAngleValue}
            />
            <Segmented
              size="sm"
              aria-label="Rotation mode"
              options={ROTATE_MODE_OPTIONS}
              value={rotateMode}
              onValueChange={setRotateMode}
            />
            <Switch
              checked={lockColumns}
              onCheckedChange={setLockColumns}
              label="Lock columns"
            />
          </>
        }
      />
    </div>
  );
}

/** A fully loaded list: searched in the browser with the server's semantics (§8). */
function SoftwareTable({
  id = "gallery-software",
  defaultHiddenColumns,
}: { id?: string; defaultHiddenColumns?: readonly string[] } = {}) {
  const scope = useContext(DemoScope);
  const [search, setSearch] = useState("");
  const rows = useMemo(
    () => searchRows(SOFTWARE, search, SOFTWARE_SEARCH, softwareColumns),
    [search],
  );
  return (
    <DataTable<Software>
      id={id}
      label={scope ? `Installed software: ${scope}` : "Installed software"}
      rows={rows}
      rowCount={rows.length}
      columns={softwareColumns}
      defaultHiddenColumns={defaultHiddenColumns}
      getRowId={(row) => row.id}
      state={{ search }}
      onStateChange={(next, change) => {
        if (change === "search") setSearch(next.search ?? "");
      }}
      search={SOFTWARE_SEARCH}
      height="auto"
      selectable={false}
      noun={{ one: "application", other: "applications" }}
    />
  );
}

/** The table's search in a floating field: the same debounce, commit and announcement. */
function ExternalSearchTable() {
  const scope = useContext(DemoScope);
  const field = useDataTableSearch();
  const [search, setSearch] = useState("");
  const rows = useMemo(
    () => searchRows(SOFTWARE, search, SOFTWARE_SEARCH, softwareColumns),
    [search],
  );
  return (
    <div className="flex w-full flex-col gap-3" data-testid="dt-external-search">
      <DataTable<Software>
        id="gallery-external-search"
        label={scope ? `Software, external search: ${scope}` : "Software, external search"}
        rows={rows}
        rowCount={rows.length}
        columns={softwareColumns}
        getRowId={(row) => row.id}
        state={{ search }}
        onStateChange={(next, change) => {
          if (change === "search") setSearch(next.search ?? "");
        }}
        search={{ ...SOFTWARE_SEARCH, placement: "external", controller: field.controller }}
        height="auto"
        selectable={false}
        noun={{ one: "application", other: "applications" }}
      />
      <div className="relative flex justify-end">
        <FloatingSearch {...field.fieldProps} />
      </div>
    </div>
  );
}

/* ── Copyable values: a CopyButton in a cell joins the row's tab stop ───────────── */
interface Adapter {
  id: string;
  device: string;
  serial: string;
  mac: string;
}
const ADAPTERS: Adapter[] = [
  { id: "a1", device: "NST-C106", serial: "8CC0481GWV", mac: "3C:52:A1:0F:7E:21" },
  { id: "a2", device: "LMN-4E5E", serial: "5CG2207QKD", mac: "3C:52:A1:14:B9:0C" },
  { id: "a3", device: "HBR-0912", serial: "MXL3310ZPT", mac: "F8:0D:AC:62:11:9E" },
];
const adapterColumn = createDataTableColumns<Adapter>();
const adapterColumns = adapterColumn.columns([
  adapterColumn.accessor("device", { header: "Device", width: 9 }),
  adapterColumn.accessor("serial", {
    header: "Serial number",
    width: 11,
    cell: ({ getValue }) => (
      <TextCell identifier copy={{ label: "Copy serial number" }}>
        {getValue()}
      </TextCell>
    ),
  }),
  adapterColumn.accessor("mac", {
    header: "MAC address",
    width: 12,
    cell: ({ getValue }) => (
      <TextCell identifier copy={{ label: "Copy MAC address" }}>
        {getValue()}
      </TextCell>
    ),
  }),
]);
function CopyableDemo() {
  return (
    <div data-testid="dt-copy">
      <DataTable<Adapter>
        id="gallery-copy"
        label="Network adapters"
        rows={ADAPTERS}
        rowCount={ADAPTERS.length}
        columns={adapterColumns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.device}
        height="auto"
        selectable={false}
        noun={{ one: "adapter", other: "adapters" }}
      />
    </div>
  );
}

/* ── A person's choice of view, a grid of cards and cards drawn by the host ─────────── */
interface DeployPackage {
  id: string;
  name: string;
  publisher: string;
  version: string;
  sizeMb: number;
}
const PACKAGE_NAMES = [
  ["Harbour Agent", "Harbour Systems"],
  ["Northwind Backup", "Northwind Data"],
  ["Lumen Remote", "Lumen Labs"],
  ["Quill Editor", "Quill Software"],
  ["Tidewater VPN", "Tidewater Networks"],
  ["Pinecone Scanner", "Pinecone Security"],
  ["Meridian Mail", "Meridian Works"],
  ["Sable Monitor", "Sable Instruments"],
  ["Orchard Notes", "Orchard Software"],
  ["Copperline Sync", "Copperline Data"],
  ["Fathom Reports", "Fathom Analytics"],
  ["Kestrel Patch", "Kestrel Security"],
] as const;
const PACKAGES: DeployPackage[] = PACKAGE_NAMES.map(
  ([name, publisher], index) => ({
    id: `p${index + 1}`,
    name,
    publisher,
    version: `${index + 2}.${index % 4}.${(index * 7) % 10}`,
    sizeMb: 40 + index * 85,
  }),
);
const packageCol = createDataTableColumns<DeployPackage>();
const NO_PACKAGES: DeployPackage[] = [];
const packageColumns = packageCol.columns([
  packageCol.accessor("name", {
    header: "Name",
    pin: true,
    width: 16,
    cardRole: "title",
    skeleton: "identity",
    sortable: true,
    cell: ({ row }) => (
      <IdentityCell
        title={row.original.name}
        subtitle={row.original.publisher}
        icon={<IconSoftware />}
      />
    ),
  }),
  packageCol.accessor("publisher", {
    header: "Publisher",
    priority: 3,
    width: 12,
    entity: (row) => ({
      name: row.publisher,
      actions: publisherActions,
      target: { name: row.publisher },
    }),
  }),
  packageCol.accessor("version", {
    header: "Version",
    priority: 2,
    width: 9,
    cell: ({ getValue }) => <TextCell identifier>{getValue()}</TextCell>,
  }),
  packageCol.accessor("sizeMb", {
    header: "Size",
    priority: 2,
    width: 7,
    align: "end",
    sortable: true,
    sortDescFirst: true,
    cell: ({ getValue }) => <NumericCell value={getValue()} unit="MB" />,
  }),
]);
/* A package's publisher is an entity of its own: right-click its cell for its actions. */
interface Publisher {
  name: string;
}
const publisherActions = defineActions<Publisher>("publisher", [
  { id: "open", label: "Show publisher", icon: IconOrganisation, group: "open", run: () => undefined },
  { id: "trust", label: "Trust publisher", icon: IconSoftware, group: "manage", run: () => undefined },
]);
const packageActions = defineActions<DeployPackage>("package", [
  { id: "remove", label: "Remove", icon: IconTrash, group: "manage", run: () => undefined },
]);
const PACKAGE_SEARCH: DataTableSearch<DeployPackage> = {
  fields: [
    { field: "Name", value: (row) => row.name },
    { field: "Publisher", value: (row) => row.publisher },
  ],
};
const PACKAGE_VIEWS: SegmentedOption<"list" | "cards">[] = [
  { value: "list", label: "List", icon: <IconList /> },
  { value: "cards", label: "Cards", icon: <IconGrid /> },
];
const packageId = (row: DeployPackage) => row.id;
/* Sample groups, by size: rows must arrive in group order. */
const smallPackage = (row: DeployPackage) => row.sizeMb < 500;
const PACKAGE_ROWS_GROUPED = [
  ...PACKAGES.filter(smallPackage),
  ...PACKAGES.filter((row) => !smallPackage(row)),
];
const PACKAGE_GROUPS: DataTableGroup[] = [
  { id: "small", label: "Under 500 MB", count: PACKAGES.filter(smallPackage).length },
  { id: "large", label: "500 MB and over", count: PACKAGES.filter((row) => !smallPackage(row)).length },
];
const PACKAGE_GROUPING = {
  groupOf: (row: DeployPackage) => (smallPackage(row) ? "small" : "large"),
  groups: PACKAGE_GROUPS,
};
const renderPackageDetail = (row: DeployPackage) => (
  <div className="dt-demo-tile-detail">
    {row.name} {row.version} from {row.publisher}
  </div>
);
const packageLabel = (row: DeployPackage) => row.name;
const renderPackageCard = (row: DeployPackage, card: DataTableCard) => (
  <div className="dt-demo-tile">
    <div className="dt-demo-tile-head">
      {card.select}
      <span className="dt-demo-tile-mark">
        <IconSoftware />
      </span>
      <span className="dt-demo-tile-actions">
        {card.expander}
        {card.actions}
      </span>
    </div>
    <div className="dt-demo-tile-name">{row.name}</div>
    <div className="dt-demo-tile-publisher">{row.publisher}</div>
    <div className="dt-demo-tile-foot">
      {card.cell("version")}
      {card.cell("sizeMb")}
    </div>
  </div>
);
const renderPackageSkeleton = () => (
  <div className="dt-demo-tile">
    <div className="dt-demo-tile-head">
      <Skeleton.Block className="dt-demo-tile-mark" radius="control" />
    </div>
    <div className="dt-demo-tile-name">
      <Skeleton.Text type="body" width="70%" />
    </div>
    <div className="dt-demo-tile-publisher">
      <Skeleton.Text type="caption" width="50%" />
    </div>
    <div className="dt-demo-tile-foot">
      <Skeleton.Text type="body" width="30%" />
    </div>
  </div>
);

function CardViewDemo() {
  const [view, setView] = useState<"list" | "cards">("cards");
  const [grid, setGrid] = useState(true);
  const [custom, setCustom] = useState(true);
  const [hold, setHold] = useState(false);
  const [loading, setLoading] = useState(false);
  const [grouped, setGrouped] = useState(false);
  const [details, setDetails] = useState(false);
  const [small, setSmall] = useState(false);
  const [menu, setMenu] = useState(true);
  const [sorting, setSorting] = useState<DataTableState["sorting"]>([]);
  const [largeOnly, setLargeOnly] = useState(false);
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const everything = searchRows(
      grouped ? PACKAGE_ROWS_GROUPED : PACKAGES,
      query,
      PACKAGE_SEARCH,
    );
    const source = largeOnly
      ? everything.filter((row) => !smallPackage(row))
      : everything;
    const sort = sorting[0];
    if (!sort || grouped) return source;
    const key = sort.id as "name" | "sizeMb";
    const order = sort.desc ? -1 : 1;
    return source.toSorted((a, b) =>
      a[key] < b[key] ? -order : a[key] > b[key] ? order : 0,
    );
  }, [grouped, largeOnly, query, sorting]);
  return (
    <div className="dt-demo">
      <div className="dt-demo-controls">
        <Toggle pressed={grid} onClick={() => setGrid((value) => !value)}>
          Grid
        </Toggle>
        <Toggle pressed={custom} onClick={() => setCustom((value) => !value)}>
          Own card design
        </Toggle>
        <Toggle pressed={hold} onClick={() => setHold((value) => !value)}>
          Keep the table when narrow
        </Toggle>
        <Toggle pressed={grouped} onClick={() => setGrouped((value) => !value)}>
          Groups
        </Toggle>
        <Toggle pressed={details} onClick={() => setDetails((value) => !value)}>
          Detail panels
        </Toggle>
        <Toggle pressed={small} onClick={() => setSmall((value) => !value)}>
          Small fixed tiles
        </Toggle>
        <Toggle pressed={menu} onClick={() => setMenu((value) => !value)}>
          Sort menu
        </Toggle>
        <Toggle pressed={loading} onClick={() => setLoading((value) => !value)}>
          Loading
        </Toggle>
      </div>
      <div className="dt-demo-frame" data-testid="dt-card-view">
        <DataTable<DeployPackage>
          id="gallery-card-view"
          label="Packages"
          rows={loading ? NO_PACKAGES : shown}
          state={{ sorting, search: query }}
          onStateChange={(next) => {
            setSorting(next.sorting);
            setQuery(next.search ?? "");
          }}
          search={PACKAGE_SEARCH}
          cardSort={menu}
          filterToggles={[
            {
              id: "large-only",
              label: "500 MB and over",
              checked: largeOnly,
              onCheckedChange: setLargeOnly,
              summary: "500 MB and over",
            },
          ]}
          loading={loading}
          grouping={grouped ? PACKAGE_GROUPING : undefined}
          renderRowDetail={details ? renderPackageDetail : undefined}
          columns={packageColumns}
          getRowId={packageId}
          getRowLabel={packageLabel}
          actions={packageActions}
          noun={{ one: "package", other: "packages" }}
          view={view === "cards" ? "cards" : hold ? "table" : "auto"}
          cardMinWidth={small ? 11 : grid ? 15 : undefined}
          cardMaxWidth={small ? 11 : undefined}
          renderCard={custom ? renderPackageCard : undefined}
          renderCardSkeleton={custom ? renderPackageSkeleton : undefined}
          toolbar={
            <div className={hold ? undefined : "dt-demo-view-switch"}>
              <Segmented
                size="sm"
                iconOnly
                aria-label="View"
                options={PACKAGE_VIEWS}
                value={view}
                onValueChange={setView}
              />
            </div>
          }
        />
      </div>
    </div>
  );
}

/* ── A phone's list: plain rows, filters by name ─────────────────────────────── */
interface Depot {
  id: string;
  name: string;
  region: string;
  devices: number;
  manager: string;
}
const DEPOT_NAMES = [
  ["Northern distribution centre", "North"],
  ["Southern depot", "South"],
  ["Harbour warehouse", "East"],
  ["Hillside workshop", "North"],
  ["Riverbank office", "West"],
  ["Eastern parts and returns counter", "East"],
  ["Hawthorn store", "South"],
  ["Mill Lane depot", "West"],
  ["Orchard Road workshop", "South"],
  ["Quayside office", "East"],
  ["Ridgeway store", "North"],
  ["Westgate warehouse", "West"],
  ["Heathfield depot", "North"],
  ["Elm Street office", "South"],
] as const;
const DEPOT_MANAGERS = ["Ada Marsh", "Ben Okafor", "Cleo Hart"] as const;
const DEPOTS: Depot[] = DEPOT_NAMES.map(([name, region], index) => ({
  id: `depot-${index + 1}`,
  name,
  region,
  devices: 12 + ((index * 37) % 90),
  manager: DEPOT_MANAGERS[index % DEPOT_MANAGERS.length] ?? "",
}));
const NO_DEPOTS: Depot[] = [];
const depotCol = createDataTableColumns<Depot>();
const depotColumns = depotCol.columns([
  depotCol.display({
    id: "glyph",
    header: "Type",
    cardRole: "media",
    media: { ratio: "1 / 1" },
    width: 4,
    cell: () => <IconOrganisation />,
  }),
  depotCol.accessor("name", {
    header: "Site",
    pin: true,
    width: 16,
    cardRole: "title",
    sortable: true,
    filter: filters.text({ field: "Name", nullable: false }),
  }),
  depotCol.accessor("region", {
    header: "Region",
    priority: 2,
    width: 8,
    filter: filters.text({ field: "Region", nullable: false }),
  }),
  depotCol.accessor("devices", {
    header: "Devices",
    priority: 2,
    width: 7,
    align: "end",
    sortable: true,
    cell: ({ getValue }) => <NumericCell value={getValue()} />,
  }),
  depotCol.accessor("manager", { header: "Manager", priority: 4, width: 10 }),
]);
const DEPOT_SEARCH: DataTableSearch<Depot> = {
  fields: [{ field: "Name", value: (row) => row.name }],
};
const depotActions = defineActions<Depot>("depot", [
  { id: "open", label: "Open", icon: IconOrganisation, group: "open", run: () => undefined },
]);
const depotId = (row: Depot) => row.id;
const depotName = (row: Depot) => row.name;
const renderDepotPanel = (row: Depot) => `${row.devices} devices, managed by ${row.manager}`;
const renderDepotRow = (row: Depot, card: DataTableCard) => (
  <div className="dt-demo-phone-row">
    {card.select}
    <span>{row.name}</span>
    {card.actions}
  </div>
);

function PlainRowsDemo() {
  const [tiles, setTiles] = useState(false);
  const [compact, setCompact] = useState(true);
  const [loading, setLoading] = useState(false);
  const [panels, setPanels] = useState(false);
  const [custom, setCustom] = useState(false);
  const [paged, setPaged] = useState(false);
  const [reorder, setReorder] = useState(false);
  const [depots, setDepots] = useState(DEPOTS);
  const [large, setLarge] = useState(false);
  const [state, setState] = useState<DataTableState>({
    sorting: [],
    filters: [{ id: "name", value: { op: "contains", value: "H" } }],
    search: "",
    pagination: { pageIndex: 0, pageSize: 25 },
    selection: {},
  });
  const pageSize = paged ? 4 : 25;
  const result = useMemo(
    () =>
      localPage(
        large ? depots.filter((row) => row.devices >= 50) : depots,
        depotColumns,
        { ...state, pagination: { ...state.pagination, pageSize } },
        DEPOT_SEARCH,
      ),
    [depots, large, state, pageSize],
  );
  return (
    <div className="dt-demo">
      <div className="dt-demo-controls">
        <Toggle pressed={tiles} onClick={() => setTiles((value) => !value)}>
          Tiles
        </Toggle>
        <Toggle pressed={compact} onClick={() => setCompact((value) => !value)}>
          Compact toolbar
        </Toggle>
        <Toggle pressed={paged} onClick={() => setPaged((value) => !value)}>
          Pages of four
        </Toggle>
        <Toggle pressed={panels} onClick={() => setPanels((value) => !value)}>
          Site panels
        </Toggle>
        <Toggle pressed={reorder} onClick={() => setReorder((value) => !value)}>
          Reorder sites
        </Toggle>
        <Toggle pressed={custom} onClick={() => setCustom((value) => !value)}>
          Own row design
        </Toggle>
        <Toggle pressed={loading} onClick={() => setLoading((value) => !value)}>
          Loading sites
        </Toggle>
      </div>
      <div className="gallery-lab-frame dt-demo-phone" data-testid="dt-plain">
        <DataTable<Depot>
          id="gallery-plain-rows"
          label="Sites"
          view="cards"
          cardVariant={tiles ? "tile" : "plain"}
          toolbarMode={compact ? "compact" : "standard"}
          rows={loading ? NO_DEPOTS : result.rows}
          rowCount={result.count}
          loading={loading}
          columns={depotColumns}
          getRowId={depotId}
          getRowLabel={depotName}
          noun={{ one: "site", other: "sites" }}
          actions={depotActions}
          state={{ ...state, pagination: { ...state.pagination, pageSize } }}
          onStateChange={setState}
          pageSizes={[pageSize]}
          search={DEPOT_SEARCH}
          filterToggles={[
            {
              id: "large",
              label: "50 devices or more",
              checked: large,
              onCheckedChange: setLarge,
              summary: "50 devices or more",
            },
          ]}
          renderRowDetail={panels ? renderDepotPanel : undefined}
          renderCard={custom ? renderDepotRow : undefined}
          reorder={reorder ? { onReorder: (move) => setDepots(move.rows) } : undefined}
        />
      </div>
    </div>
  );
}

/* ── Attachments: a media column ─────────────────────────────────────────────── */

interface Attachment {
  id: string;
  name: string;
  kind: "Photo" | "Document";
  bytes: number;
  added: number;
  src?: string;
}

const ATTACHMENT_DAY = Date.parse("2026-10-28T01:00:00Z");
const ATTACHMENTS: Attachment[] = [
  { id: "a1", name: "Harbour wall, north end.jpg", kind: "Photo", bytes: 2_516_582, added: ATTACHMENT_DAY - 3_600_000, src: SCENE_IMAGES.harbour },
  { id: "a2", name: "Dune fence after the storm.jpg", kind: "Photo", bytes: 3_145_728, added: ATTACHMENT_DAY - 7_200_000, src: SCENE_IMAGES.dunes },
  { id: "a3", name: "Inspection report.pdf", kind: "Document", bytes: 482_304, added: ATTACHMENT_DAY - 86_400_000 },
  { id: "a4", name: "Ridge track, survey point 4.jpg", kind: "Photo", bytes: 1_887_436, added: ATTACHMENT_DAY - 90_000_000, src: SCENE_IMAGES.ridge },
  { id: "a5", name: "Lighting at dusk.jpg", kind: "Photo", bytes: 2_202_009, added: ATTACHMENT_DAY - 172_800_000, src: SCENE_IMAGES.dusk },
];

function ByteSize({ bytes }: { bytes: number }) {
  return <>{formatBytes(bytes)}</>;
}

const attachmentColumns = (() => {
  const col = createDataTableColumns<Attachment>();
  return col.columns([
    col.display({
      id: "preview",
      header: "Preview",
      width: 6,
      grow: false,
      pin: true,
      cardRole: "media",
      media: { ratio: "4 / 3" },
      cell: ({ row }) =>
        row.original.src ? <img src={row.original.src} alt="" loading="lazy" /> : <IconFileDocument className="text-fg-muted" />,
    }),
    col.accessor("name", { header: "Name", width: 16, cardRole: "title", pin: true }),
    col.accessor("kind", { header: "Kind", width: 7, cardRole: "subtitle" }),
    col.accessor("bytes", { header: "Size", width: 6, align: "end", cell: ({ getValue }) => <ByteSize bytes={getValue()} /> }),
    col.accessor("added", { header: "Added", width: 8, cell: ({ getValue }) => <RelativeTime value={getValue()} /> }),
  ]);
})();

function AttachmentsDemo() {
  const [view, setView] = useState<"list" | "cards">("cards");
  const [rows, setRows] = useState(ATTACHMENTS);
  const next = useRef(1);
  const add = (files: File[]) =>
    setRows((current) => [
      ...files.map((file) => ({
        id: `new-${next.current++}`,
        name: file.name,
        kind: file.type.startsWith("image/") ? ("Photo" as const) : ("Document" as const),
        bytes: file.size,
        added: Date.now(),
        src: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
      })),
      ...current,
    ]);
  return (
    <div className="dt-demo-frame" data-testid="dt-attachments">
      <DataTable<Attachment>
        id="gallery-attachments"
        label="Attachments"
        rows={rows}
        columns={attachmentColumns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        selectable
        noun={{ one: "attachment", other: "attachments" }}
        view={view === "cards" ? "cards" : "auto"}
        cardMinWidth={12}
        toolbar={
          <>
            <FileDrop variant="compact" className="w-auto" aria-label="Add attachments" onFiles={add} />
            <Segmented size="sm" iconOnly aria-label="View" options={PACKAGE_VIEWS} value={view} onValueChange={setView} />
          </>
        }
      />
    </div>
  );
}

/* ── Detail panels ─────────────────────────────────────────────────────────────── */

const orderColumns = (() => {
  const col = createDataTableColumns<Order>();
  return col.columns([
    col.accessor("reference", {
      header: "Order",
      width: 9,
      cardRole: "title",
    }),
    col.accessor("customer", {
      header: "Customer",
      width: 14,
      grow: true,
      cardRole: "subtitle",
    }),
    col.accessor("status", { header: "Status", width: 8, cardRole: "meta" }),
    col.accessor("total", {
      header: "Total",
      width: 8,
      align: "end",
      cardRole: "meta",
      cell: ({ row }) => <NumericCell value={row.original.total} unit="AUD" />,
    }),
  ]);
})();

function OrderPanel({ order }: { order: Order }) {
  return (
    <dl className="dt-demo-panel" data-testid={`order-panel-${order.id}`}>
      {order.lines.map((line) => (
        <div key={line.item}>
          <dt>{line.item}</dt>
          <dd>{line.quantity} ×</dd>
        </div>
      ))}
    </dl>
  );
}

const renderOrderPanel = (order: Order) => <OrderPanel order={order} />;
const orderHasLines = (order: Order) => order.lines.length > 0;
const orderPanelHeight = (order: Order) => 2 + order.lines.length * 2;
const ORDER_STATE = { expanded: ["ord-1002"] };

function DetailPanelsDemo() {
  return (
    <div className="gallery-lab-frame dt-demo-rows" data-testid="dt-panels">
      <DataTable
        id="gallery-detail-panels"
        label="Orders"
        rows={ORDERS}
        columns={orderColumns}
        getRowId={(order) => order.id}
        getRowLabel={(order) => order.reference}
        noun={{ one: "order", other: "orders" }}
        pageSizes={[ORDERS.length]}
        defaultState={ORDER_STATE}
        renderRowDetail={renderOrderPanel}
        canExpandRow={orderHasLines}
        rowDetailHeight={orderPanelHeight}
      />
    </div>
  );
}

/* ── Lazy tree ─────────────────────────────────────────────────────────────────── */

const folderColumns = (() => {
  const col = createDataTableColumns<Folder>();
  return col.columns([
    col.accessor("name", {
      header: "Name",
      width: 16,
      grow: true,
      cardRole: "title",
    }),
    col.accessor("kind", { header: "Type", width: 8, cardRole: "meta" }),
    col.accessor("modified", {
      header: "Modified",
      width: 9,
      cardRole: "meta",
    }),
    col.accessor("sizeMb", {
      header: "Size",
      width: 7,
      align: "end",
      cardRole: "meta",
      cell: ({ row }) => <NumericCell value={row.original.sizeMb} unit="MB" />,
    }),
  ]);
})();

const LOAD_DELAY_MS = 500;
const FOLDER_STATE = { expanded: ["projects"] };
const FOLDER_SEARCH: DataTableSearch<Folder> = {
  fields: [{ field: "Name", value: (folder) => folder.name }],
  placeholder: "Search folders",
};
const CHILD_PAGE = 4;
const folderId = (folder: Folder) => folder.id;
const folderChildren = (folder: Folder) => folder.children;
const withChildren = (folder: Folder, children: Folder[]): Folder => ({
  ...folder,
  children,
});

/** One folder's next page, as the demo's server returns it. */
function withLoaded(folders: readonly Folder[], id: string): Folder[] {
  return folders.map((folder) => {
    if (folder.id === id)
      return {
        ...folder,
        children: (FOLDER_CHILDREN[id] ?? []).slice(
          0,
          (folder.children?.length ?? 0) + CHILD_PAGE,
        ),
      };
    return folder.children
      ? { ...folder, children: withLoaded(folder.children, id) }
      : folder;
  });
}

function LazyTreeDemo() {
  const [folders, setFolders] = useState<readonly Folder[]>(FOLDERS);
  const [query, setQuery] = useState("");
  const failNext = useRef(false);
  const [failing, setFailing] = useState(false);
  const filtered = useMemo(
    () =>
      query
        ? filterTreeRows({
            rows: folders,
            getSubRows: folderChildren,
            withSubRows: withChildren,
            getRowId: folderId,
            matches: (folder) =>
              folder.name.toLowerCase().includes(query.toLowerCase()),
          })
        : null,
    [folders, query],
  );
  const context = filtered?.context;
  const tree = useMemo<DataTableTree<Folder>>(
    () => ({
      getSubRows: folderChildren,
      hasChildren: (folder) => folder.childCount > 0,
      getChildCount: (folder) => folder.childCount,
      isContext: (folder) => context?.has(folder.id) ?? false,
      onLoadChildren: async (folder) => {
        await new Promise((resolve) => setTimeout(resolve, LOAD_DELAY_MS));
        if (failNext.current) {
          failNext.current = false;
          setFailing(false);
          throw new Error("Not available");
        }
        setFolders((current) => withLoaded(current, folder.id));
      },
    }),
    [context],
  );
  return (
    <div className="dt-demo">
      <div className="dt-demo-controls">
        <Button
          size="sm"
          variant={failing ? "soft" : "ghost"}
          aria-pressed={failing}
          onClick={() => {
            failNext.current = !failing;
            setFailing(!failing);
          }}
        >
          Fail next load
        </Button>
      </div>
      <div className="gallery-lab-frame dt-demo-rows" data-testid="dt-tree">
        <DataTable
          id="gallery-lazy-tree"
          label="Shared folders"
          rows={filtered?.rows ?? folders}
          columns={folderColumns}
          getRowId={folderId}
          getRowLabel={(folder) => folder.name}
          noun={{ one: "folder", other: "folders" }}
          pageSizes={[FOLDERS.length]}
          defaultState={FOLDER_STATE}
          tree={tree}
          search={FOLDER_SEARCH}
          onStateChange={(state) => setQuery(state.search ?? "")}
        />
      </div>
    </div>
  );
}

export default function DataTableGallery() {
  return (
    <DeviceGallery>
      <DataTableSection />
    </DeviceGallery>
  );
}

const DELIVERIES = ["Harbour Café", "Cedar Studio", "Northside Library", "Meridian Hall", "Orbit Cycles", "Willow Clinic", "Quay Books", "Station Bakery", "Fern Nursery"].map((place, index) => ({ id: String(index), place, items: 3 + index * 2 }));
const deliveryColumn = createDataTableColumns<(typeof DELIVERIES)[number]>();
const DELIVERY_COLUMNS = deliveryColumn.columns([
  deliveryColumn.accessor("place", { header: "Place", width: 14, cardRole: "title" }),
  deliveryColumn.accessor("items", { header: "Items", width: 8 }),
]);

function PullRefreshTable() {
  return (
    <div className="h-80 w-full" data-testid="pull-refresh-table">
      <DataTable
        id="gallery-pull-refresh"
        label="Deliveries to refresh"
        rows={DELIVERIES}
        columns={DELIVERY_COLUMNS}
        getRowId={(row) => row.id}
        onPullRefresh={() => wait(1200)}
      />
    </div>
  );
}

function DataTableSection() {
  return (
    <SectionPage>
      <Specimen
        title="Endpoints"
        description="1,284 endpoints from a mock server (300–700 ms). Sort, page, resize and select; Shift-click multi-sorts headers and selects a range of rows. State lives in the URL. The ⋯ menu, right-click and the bulk bar run the endpoint actions."
        layout="bare"
        wide
      >
        <EndpointsDemo />
      </Specimen>

      <Specimen
        title="Columns follow the container"
        description="Narrow the frame: the lowest-priority columns fold into “+N”, which shows them under each row. Below 36rem the rows become cards. Drag the corner to resize freely."
        layout="bare"
        wide
      >
        <ResponsiveDemo />
      </Specimen>

      <Specimen
        title="Card view"
        description="The switch in the toolbar holds cards at any width; List goes back to following the table's width, so it is hidden where cards would show anyway. cardMinWidth lays cards in a grid, and renderCard draws their content, with the table keeping selection, focus and the row's actions."
        layout="bare"
        wide
      >
        <CardViewDemo />
      </Specimen>

      <Specimen
        title="Swipe actions"
        description="On a touch screen, swipe a card for the actions swipeActions names. The ⋯ menu holds the same actions, and Remove asks first from either."
        layout="bare"
        wide
      >
        <SwipeCardsDemo />
      </Specimen>

      <Specimen
        title="Plain rows"
        description='cardVariant="plain" draws cards as rows with a separator: a leading picture, the title, one detail line and a trailing value. Active filters that do not fit beside the toolbar take a line under it.'
        layout="bare"
        wide
      >
        <PlainRowsDemo />
      </Specimen>

      <Specimen
        title="Media column"
        description="The media card role draws a column across the top of each card, in its media.ratio, and as a thumbnail in the table. A compact FileDrop in the toolbar adds files."
        layout="bare"
        wide
      >
        <AttachmentsDemo />
      </Specimen>

      <Specimen
        title="Default columns"
        description="Installed and Size start in row details. The column chooser keeps every field available, saves explicit choices and restores the application's defaults with Reset columns. Cards keep those fields in their own expandable details."
        layout="bare"
        wide
      >
        <SoftwareTable
          id="gallery-default-columns"
          defaultHiddenColumns={["installed", "sizeMb"]}
        />
      </Specimen>

      <Specimen
        title="Grouped rows"
        description="A header per group with the server's count that collapses (click, Enter or Space; ← and →; Alt-click for every group). Each group pages on its own with “Show more”, so one large group never buries the rest. Here: endpoints by operating system, macOS collapsed."
        layout="bare"
        wide
      >
        <GroupedDemo />
      </Specimen>

      <Specimen
        title="Infinite loading"
        description="Rows load 50 at a time from the mock server as the end of the list comes near, instead of pages. Sorting and the search start a new list from the top. Fail next batch makes the next request fail, so the end of the list offers Retry."
        layout="bare"
        wide
      >
        <InfiniteDemo />
      </Specimen>

      <Specimen
        title="Detail panels"
        description="An expander opens host content under a row: the chevron, or → and ← on a focused row. Panels render when they open and are measured, so heights can differ. Order 1002 starts open; 1003 has no lines, so it has no expander. The header's button opens this page's rows and fetches nothing."
        layout="bare"
        wide
      >
        <DetailPanelsDemo />
      </Specimen>

      <Specimen
        title="Lazy tree"
        description="Children load when a folder opens, in the space they will take. Projects starts open; Archive holds more than one batch, so it ends in Show more. Fail next load makes the next request fail, with Retry in place. A search keeps the path to each match, drawn quieter, and opens it without changing what is open."
        layout="bare"
        wide
      >
        <LazyTreeDemo />
      </Specimen>

      <Specimen
        title="Editable inventory"
        description="Enter, F2 or double-click edits a cell. Tab saves and moves to the next field. Locked sample rejects saves. Export uses the selected rows when present; header menus and grips change column order."
        layout="bare"
        wide
      >
        <InventoryDemo />
      </Specimen>

      <Specimen
        title="Reorderable rows"
        description="Drag a row by the grip at its start, or focus the grip, press Space and use the arrow keys. The host owns the order and saves each move. Running jobs are locked, and sorting by Estimate disables reordering. Server saves after 600 ms; Server fails reverts the move."
        layout="bare"
        wide
      >
        <ReorderDemo />
      </Specimen>

      <Specimen
        title="Short containers"
        description="The table keeps its rows and steps down its status bar as the height shrinks."
        layout="bare"
        wide
      >
        <div className="dt-demo-heights">
          {HEIGHTS.map((frame) => (
            <figure key={frame.id} className="gallery-lab-cell dt-demo-height">
              <div
                className="gallery-lab-frame"
                data-lab-frame={frame.id}
                data-testid={`dt-${frame.id}`}
                style={{ height: `${frame.rem}rem` }}
              >
                <FrameTable
                  id={`gallery-endpoints-${frame.id}`}
                  label={frame.label}
                />
              </div>
              <figcaption className="gallery-example-label">
                {frame.label}
              </figcaption>
            </figure>
          ))}
        </div>
      </Specimen>

      <Specimen
        title="Auto height"
        description="Grows with its rows instead of scrolling inside. Read-only lists switch selection off."
        layout="bare"
      >
        <div data-testid="dt-auto">
          <SoftwareTable />
        </div>
      </Specimen>

      <Specimen
        title="Matrix: rotated headers, column groups and summary rows"
        description="Skills and capability matrices combine rotated column headers, a sticky category header band with one-click group visibility in the Columns menu, host-supplied sticky summary rows, and icon-annotated clickable headers."
        layout="bare"
        wide
      >
        <RotatedMatrixDemo />
      </Specimen>

      <Specimen
        title="Copyable values"
        description="TextCell's copy option adds a CopyButton after a value. Tab from the focused row reaches the row's buttons, then leaves the table; the buttons in other rows stay out of the Tab order. Your own focusable content takes the same tab index from useRowTabIndex."
        layout="bare"
      >
        <CopyableDemo />
      </Specimen>

      <Specimen
        title="Cells"
        description="Helpers for the cells Glass UX tables repeat. Numbers are tabular with a thin space before units; times are relative with the absolute time on hover."
      >
        <Example label="Identity">
          <span className="dt-demo-cell">
            <IdentityCell
              title="NST-C106"
              subtitle="AzureAD\MiraRowan"
              status="online"
            />
          </span>
          <span className="dt-demo-cell">
            <IdentityCell
              title="LMN-4E5E"
              subtitle="LMN-4E5E\Front Counter"
              status="warning"
              statusLabel="Needs restart"
            />
          </span>
        </Example>
        <Example label="Status">
          <StatusBadge status="online" size="sm" />
          <StatusBadge status="offline" size="sm" />
          <StatusBadge status="warning" size="sm">
            Needs restart
          </StatusBadge>
          <StatusBadge status="error" size="sm">
            Agent error
          </StatusBadge>
          <StatusBadge status="installing" size="sm" />
          <Badge tone="info" marker="dot" size="sm">
            Update scheduled
          </Badge>
        </Example>
        <Example label="Time, number, trend">
          <span className="dt-demo-cell">
            <RelativeTime value={TWO_MINUTES_AGO} />
          </span>
          <span className="dt-demo-cell">
            <NumericCell value={7.8} unit="GB" fractionDigits={1} />
          </span>
          <span className="dt-demo-cell dt-demo-spark">
            <SparklineCell
              values={[
                12, 14, 11, 18, 23, 19, 16, 22, 31, 27, 24, 21, 18, 20, 26, 29,
                25, 22, 19, 23,
              ]}
              domain={PERCENT}
              unit="%"
              label="CPU"
            />
          </span>
          <span className="dt-demo-cell dt-demo-spark">
            <SparklineCell
              values={[61, 64, 70, 72, 69, 75, 81, 84, 88, 91]}
              domain={PERCENT}
              unit="%"
              label="CPU"
              tone="danger"
            />
          </span>
        </Example>
      </Specimen>

      <Specimen title="External search" description="placement: &quot;external&quot; leaves the field out of the toolbar. useDataTableSearch connects any SearchField or FloatingSearch to the table, with the toolbar's debounce, commit on Enter or blur, and return to the first page." layout="bare" wide>
        <ExternalSearchTable />
      </Specimen>
      <Specimen title="Compact header" description='Use toolbarMode="compact" to put search and options in the header. Options includes filters, hidden fields and export. Cards show the same controls beside the count.' layout="bare" wide>
        <CompactTableDemo compact />
      </Specimen>

      <Specimen title="Pull to refresh" description="With onPullRefresh, a touch screen refreshes the rows when they are pulled down from the top. The options menu gains Refresh." layout="bare" wide>
        <PullRefreshTable />
      </Specimen>

      <ContainerLab>
        {(preset) => (
          <FrameTable
            id={`gallery-endpoints-lab-${preset?.id ?? "free"}`}
            pageSize={25}
          />
        )}
      </ContainerLab>

      <Rules
        do={[
          "Give every column a priority so the table knows what to fold first.",
          "Keep sorting, the search, page and page size in the URL with useTableUrlState.",
          "Give every table a search on its identifying columns; the field sits beside Filters.",
          "Pass the entity's ActionSet; the ⋯ menu, right-click and bulk bar all read it. Rows of different kinds pass getRowActions.",
          "Group on the server: a grouped count for the headers, one query per expanded group.",
          "Write empty states as one fact plus the action that fixes it.",
          "Keep a manual order in the host's data; return a promise from reorder.onReorder to save it.",
          "Load long feeds and logs with infinite and an offset or cursor; keep the sort, filters and search in the URL.",
          "Let the table fill a pane with a definite height; it scrolls inside itself.",
        ]}
        dont={[
          "Hide columns with media queries; the table measures its own container.",
          "Put a banner above the table for errors or new rows; both happen in place.",
          "Hand-build a row menu next to the table's own.",
          "Count a group's rows in the browser; the header shows the server's count.",
          "Load every row up front and page it in the browser; ask the server for the next batch.",
          "Store a manual order in table preferences or the URL; it is the host's data.",
          "Size columns in px; widths are rem so they scale with the interface.",
          "Wrap the table in another glass layer; the header is an inset fill.",
        ]}
      />

      <TokenTable
        tokens={[
          ["--row-h", "Body row height (density)"],
          ["--row-h-header", "Header height (density)"],
          ["--check-size", "Selection checkbox"],
          ["--control-h-sm", "Row and pager buttons"],
          ["--glass-fill-inset", "Header fill"],
          ["--line", "Row hairlines (at 70%)"],
          ["--fill-hover", "Hovered row"],
          ["--accent-soft", "Selected row and bulk bar"],
          ["--accent-ring", "Focused row"],
          ["--radius-item", "Row corners"],
          ["--radius-control", "Header band"],
          ["--surface-2", "Pinned cells while scrolled sideways"],
          ["--duration-slower", "Live-update flash (×2.5)"],
          ["--fg-muted", "Reorder grip"],
          ["--shadow-3", "Lifted row while reordering"],
          ["--accent-line", "Reorder drop slot and lifted edge"],
          ["--duration-base", "Rows parting while reordering"],
        ]}
      />
    </SectionPage>
  );
}
