import { MessagesProvider, useMessages } from "../../lib/i18n/use-messages.js";
import { dataTableMessages } from "./messages.js";
import { CellEditStore } from "./edit-state.js";
import { EditingContext } from "./editing.js";
import { PullRefreshIndicator, usePullRefresh } from "../pull-refresh/index.js";
import { ExportMenu } from "./export-menu.js";
import { exportCsv, exportTsv, type DataTableExportColumn } from "./export.js";
import { writeClipboardText } from "../../lib/clipboard.js";
import { readingKey } from "../../lib/direction.js";
import { ActionMenuItems } from "../actions/index.js";
import { hasSwipeActions } from "../actions/swipe-types.js";
import { normaliseColumnOrder, moveColumn } from "./column-order.js";
import { DragDropProvider } from "../drag-drop/index.js";
import { useHasDragDropProvider } from "../drag-drop/drag-drop.js";
import {
  functionalUpdate,
  useTable,
  type ColumnFiltersState,
  type ColumnPinningState,
  type ColumnSizingState,
  type ColumnVisibilityState,
  type Row,
  type RowSelectionState,
  type Updater,
  type RowData,
} from "@tanstack/react-table";
import type { Virtualizer } from "@tanstack/react-virtual";
import {
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  IconArrowUp,
  IconMoreHorizontal,
} from "../../icons/generated/icons.js";
import {
  resolveActions,
  type ActionSurface,
  type ResolvedAction,
} from "../../lib/actions/actions.js";
import { cx } from "../../lib/cx.js";
import { useElementSize } from "../../lib/use-element-size.js";
import { useMediaQuery } from "../../lib/use-media-query.js";
import { observeElementSize, observeElementSizes } from "../../lib/resize-observer.js";
import { useScrollEdges } from "../../lib/use-scroll-edges.js";
import { Button } from "../button/index.js";
import { isChord, matchesShortcut, usePlatform } from "../kbd/index.js";
import { KeymapContext } from "../keymap/context.js";
import { keymapClaims } from "../keymap/dispatcher.js";
import { Menu, MenuPrimitive } from "../menu/index.js";
import { toast } from "../toast/index.js";
import { TooltipPopup, TooltipPrimitive } from "../tooltip/index.js";
import {
  RowActionsMenu,
  RowContextMenu,
  type MenuContent,
} from "./actions-menu.js";
import {
  BodyMessage,
  RetryButton,
  SkeletonRows,
  VirtualRows,
  type BodyExpansion,
} from "./body.js";
import {
  ChildAnnouncer,
  ChildMoreLine,
  ChildStatusLine,
  DetailLine,
} from "./expansion-lines.js";
import {
  expandableIds,
  expansionLines,
  hasOpenLines,
  survivingLine,
  unloadedSelection,
  type BodyLine,
  type ChildState,
  type ExpansionPlan,
} from "./expansion.js";
import { ExpandAllButton } from "./row-expander.js";
import { childStatus, useChildLoads } from "./use-child-loads.js";
import { drawnLines, lineInNextRow, linesAcross } from "./card-grid.js";
import { LoadMoreCard, LoadMoreRow, useLoadMore } from "./infinite.js";
import { useHeaderWheel } from "./wheel.js";
import {
  CARD_INLINE_STATUS_REM,
  CardList,
  cardLayout,
  plainLayout,
  SkeletonCards,
} from "./cards.js";
import {
  columnIdOf,
  resolveColumnMeta,
  type DataTableColumn,
} from "./columns.js";
import {
  dataTableFeatures,
  type DataColumnMeta,
  type DataTableFeatures,
} from "./features.js";
import { ActiveFilterLine, FilterBar } from "./filters/bar.js";
import { useChipRemoval, type RemoveChip } from "./filters/chip-removal.js";
import { emptyText } from "./search/empty-text.js";
import { normalizeSearch } from "./search/types.js";
import {
  ToolbarSearch,
  type SearchHandle,
  type ToolbarSearchBinding,
} from "./search/toolbar-search.js";
import { cellFilter, CellFilterItems } from "./filters/cell-menu.js";
import { useFilterController } from "./filters/controller.js";
import { FilterPopover } from "./filters/popover.js";
import { DataTableFooter } from "./footer.js";
import { formatCount, formatNumber } from "./format.js";
import { LocaleProvider, useLocale } from "../../lib/locale/use-locale.js";
import {
  DEFAULT_GROUP_PAGE_SIZE,
  EMPTY_GROUP_STATE,
  groupItems,
  setCollapsed,
  showMore,
  toggleCollapsed,
  type DataTableGroupState,
} from "./grouping.js";
import {
  ColumnMenu,
  DataTableHeader,
  CardSortMenu,
  SettingsMenu,
  SortGroups,
  type HeaderController,
} from "./header.js";
import {
  resolveSummaryRows,
  type SettingsColumnItem,
} from "./column-groups.js";
import { DataTableSummary } from "./summary.js";
import {
  computeRotatedHeaderMetrics,
  headerRotateMaxHeightRem,
  resolveHeaderAngle,
  type RotatedHeaderMeasurement,
} from "./header-rotate.js";
import {
  columnKey,
  columnVars,
  computeColumnLayout,
  cssVar,
  detailHeight,
  orderColumns,
  type LayoutColumn,
} from "./layout.js";
import { useLiveRows } from "./live.js";
import { useTablePreferences } from "./persist.js";
import {
  keyboardResize,
  measureContentWidth,
  startPointerResize,
} from "./resize.js";
import {
  applyMove,
  clampLine,
  moveRow,
  reorderUnavailable,
  revealSlot,
  ReorderSession,
  startPointerReorder,
  type LineBox,
  type PointerReorder,
  type ReorderIds,
} from "./reorder.js";
import type { GripController } from "./reorder-handle.js";
import { columnInfos, type RowController } from "./row.js";
import { resolveRowActions } from "./row-actions.js";
import { remPx } from "../../lib/rem.js";
import {
  pageSelection,
  selectedCount,
  selectRange,
  toggleOne,
  togglePage,
} from "./selection.js";
import type {
  DataTableDensity,
  DataTableFilterToggle,
  DataTableProps,
  DataTableRowMove,
  DataTableState,
  DataTableStateChange,
  DataTableStateChangeDetails,
} from "./types.js";

/* ── Geometry mirrored from data-table.css (rem at --ui-scale 1, scaled by the root size) ── */
/** --fa-dt-select-w: the checkbox column. */
const SELECT_WIDTH = 2.625;
/** --fa-dt-grip-w: the reorder grip column (the checkbox column's width). */
const GRIP_WIDTH = 2.625;

/** --space-1 and --space-2: gaps and padding in the trailing cell. */
const TRAIL_GAP = 0.25;
/** A plain card row with a detail line (rem), for the count of placeholders. Mirrors `.fa-dt-plain`. */
const PLAIN_ROW_REM = 3.875;
const TRAIL_PAD = 1;
/** The "+N" detail line: --fa-dt-detail-field, gaps, line height and bottom padding. */
const DETAIL = {
  field: 11,
  gap: 1.5,
  gapY: 0.5,
  line: 2.5,
  padTop: 0,
  padBottom: 0.75,
  inset: 0,
};
const DETAIL_INLINE_PAD = 1.5;
/** A panel's height before it is measured, in rem, unless `rowDetailHeight` says otherwise. */
const PANEL_ESTIMATE = 12;
/** Below this height (rem) the footer collapses to a one-line pager. */
const COMPACT_HEIGHT = 14;
/**
 * Below this height (rem) only the status bar shows. Measured here rather than with a
 * block-size container query: a size query that the frame depends on makes every row mount
 * and footer update re-run style and layout for the whole table (docs/performance.md).
 */
const STATUS_ONLY_HEIGHT = 7;
const DEFAULT_PAGE_SIZES = [25, 50, 100] as const;

function stableKey(value: unknown) {
  try {
    return JSON.stringify(value) ?? "";
  } catch {
    return String(value);
  }
}

type TableRow = Row<DataTableFeatures, RowData>;
type Line = BodyLine<TableRow>;
const lineKeyOf = (line: Line) =>
  line.kind === "row" ? line.row.id : line.key;
const NO_IDS: readonly string[] = [];
const EMPTY_SET: ReadonlySet<string> = new Set();

/** A new sort or filter starts every group on its first page, as it starts a flat table on page 1. */
function firstGroupPages(current: DataTableState): Partial<DataTableState> {
  return current.groups && Object.keys(current.groups.shown).length
    ? { groups: { ...current.groups, shown: {} } }
    : {};
}

/** A panel's element id: row ids may hold anything an id may not. */
const panelIdOf = (domId: string, rowId: string) =>
  `${domId}-panel-${encodeURIComponent(rowId)}`;

/** A click that ends a drag selecting text in the row: not a press (rowOpen "click"). */
function endsTextSelection(row: Element) {
  const selection =
    typeof window === "undefined" ? null : window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount)
    return false;
  return selection.getRangeAt(0).intersectsNode(row);
}

function isInteractive(target: EventTarget | null, row: Element) {
  if (!(target instanceof Element)) return false;
  const control = target.closest(
    "button, a, input, textarea, select, [role='checkbox'], [data-dt-interactive]",
  );
  return Boolean(control && row.contains(control) && control !== row);
}

/**
 * Below this width (rem) the sort choices join the columns menu. The toolbar's filter strip gives way
 * to its tools below the same width (filters.css), so one more button would sit over the strip.
 */
const CARD_SORT_FOLD_REM = 36;

/** Below this width (rem) active filters that do not fit take their own line, and touch toolbars use plain icons. */
const PHONE_REM = 36;

/** Below this width (rem) the filter strip's own controls take less of the line. */
const FILTERS_COMPACT_REM = 30;

/** `swipeActions`: nothing of it loads, listens or renders in a table without them. */
const CardSwipe = /* @__PURE__ */ lazy(() => import("./card-swipe.js")) as unknown as typeof import("./card-swipe.js").default;

/** The columns menu with no column choices: a host's own cards decide what they show. */
const NO_COLUMNS: ReadonlyArray<{
  id: string;
  label: string;
  hideable: boolean;
}> = [];

/** Quiet time after the last search or filter change before the result count is announced. */
const RESULTS_ANNOUNCE_DELAY = 500;

function globalDensity(): DataTableDensity {
  if (typeof document === "undefined") return "comfortable";
  return document.documentElement.getAttribute("data-density") === "compact"
    ? "compact"
    : "comfortable";
}

/** A move shown before the host's rows reflect it (pending: its promise has not settled). */
interface ShownMove extends ReorderIds {
  /** The `rows` it was made on: once settled, new rows from the host replace it. */
  source: readonly unknown[];
  /** Current operation or connection status. */
  status: "pending" | "settled";
  token: number;
}

/** What a lifted row needs: its line, its range, and how to measure the lines. */
interface Lift {
  rowId: string;
  label: string;
  line: number;
  first: number;
  last: number;
  group?: { id: string; label: string };
  root: HTMLElement;
  container: HTMLElement;
  element: HTMLElement;
  measure: (index: number) => LineBox;
  gap: number;
}

type ActiveReorder =
  | { kind: "pointer"; rowId: string; key: unknown; drag: PointerReorder }
  | {
      kind: "keyboard";
      rowId: string;
      key: unknown;
      lift: Lift;
      session: ReorderSession;
    };

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as { then?: unknown } | null | undefined)?.then === "function";

interface Metrics {
  /** Current pixel size of one rem used for layout measurement. */
  rem: number;
  gutter: number;
  rowHeight: number;
  button: number;
  /** Space between neighbouring icon buttons (px), wider on touch. */
  toolGap: number;
  bodyHeight: number;
}

const NO_TOGGLES: readonly DataTableFilterToggle[] = [];

/**
 * Inside a host DragDropProvider the table joins it, so a Draggable in a cell reaches the host's
 * zones (a Scheduler beside the table). Its columns keep their own words and instructions
 * (header.tsx), and their ids and types are the table's own. Without one it brings its own.
 */
function TableDragDrop({ children }: { children: ReactNode }) {
  return useHasDragDropProvider() ? children : <DragDropProvider>{children}</DragDropProvider>;
}

/**
 * The one data table (R16). Server-side sorting and pagination, container-aware columns
 * (priority hiding → "+N" detail → card list), resizable and pinnable columns persisted
 * per user, selection with a bulk bar over the status bar, row ⋯ and right-click menus
 * from the entity's ActionSet, live updates that flash in place, and loading, empty and
 * error states that keep the table's box, opt-in row reordering by drag or keyboard
 * (`reorder`) that leaves the order to the host, and opt-in detail panels (`renderRowDetail`)
 * and tree rows with lazy children (`tree`).
 */

export function DataTable<T extends RowData>(props: DataTableProps<T>) {
  const {
    id,
    label,
    rows,
    columns,
    getRowId,
    rowCount,
    cursor,
    pageSizes = DEFAULT_PAGE_SIZES,
    loading = false,
    refetching = false,
    error,
    onRetry,
    emptyMessage,
    emptyAction,
    emptyIcon,
    selectable = true,
    actions,
    getRowActions,
    grouping,
    renderRowActions,
    renderRowContextMenu,
    renderBulkActions,
    height = "fill",
    live = false,
    updatedAt,
    toolbar,
    search,
    filterToggles,
    status,
    view = "auto",
    cardBreakpoint = 36,
    cardMinWidth,
    cardMaxWidth,
    cardVariant = "tile",
    cardSort = true,
    renderCard,
    renderCardSkeleton,
    className,
    reorder,
  } = props;
  const locale = useLocale(props.locale);
  const messages = useMessages(dataTableMessages, {
    labels: props.labels,
    locale,
  });
  const m = messages;
  const providedMessages = useMemo(
    () => ({ dataTable: messages }),
    [messages],
  );
  const reorderMessages = {
    lifted: m.reorderLifted,
    moved: m.reorderMoved,
    dropped: m.reorderDropped,
    cancelled: m.reorderCancelled,
    failed: m.reorderFailed,
    instructions: m.reorderInstructions,
    hint: m.reorderHint,
  };
  const [notice, setNotice] = useState("");
  const announceCell = useCallback(
    (message: string) =>
      setNotice((current) =>
        current === message ? `${message}\u00a0` : message,
      ),
    [],
  );
  const editNavigation = useRef<
    (rowId: string, columnId: string, delta: -1 | 1) => boolean
  >(() => false);
  const pendingEditFocus = useRef<{ rowId: string; columnId: string } | null>(
    null,
  );
  const navigateEdit = useCallback(
    (rowId: string, columnId: string, delta: -1 | 1) =>
      editNavigation.current(rowId, columnId, delta),
    [],
  );
  const editStore = useMemo(() => new CellEditStore(), [id]);
  const editContext = useMemo(
    () => ({
      save: props.onCellEdit,
      announce: announceCell,
      store: editStore,
      navigate: navigateEdit,
    }),
    [props.onCellEdit, announceCell, editStore, navigateEdit],
  );
  const reorderable = Boolean(reorder);
  // Grouped tables load each group's rows in place ("Show more") instead.
  const infinite = grouping ? undefined : props.infinite;
  const domId = useId();
  const tree = props.tree;
  const renderRowDetail = props.renderRowDetail;
  const expandable = Boolean(tree || renderRowDetail);

  /* ── State: each slice controlled by the caller or owned here ─────────────────── */
  const [inner, setInner] = useState<DataTableState>(() => ({
    sorting: props.defaultState?.sorting ?? [],
    filters: props.defaultState?.filters ?? [],
    search: props.defaultState?.search ?? "",
    pagination: props.defaultState?.pagination ?? {
      pageIndex: 0,
      pageSize: pageSizes[0] ?? 25,
    },
    selection: props.defaultState?.selection ?? {},
    groups: props.defaultState?.groups ?? EMPTY_GROUP_STATE,
    expanded: props.defaultState?.expanded ?? NO_IDS,
  }));
  const sorting = props.state?.sorting ?? inner.sorting;
  const filters = props.state?.filters ?? inner.filters;
  const pagination = props.state?.pagination ?? inner.pagination;
  const selection = props.state?.selection ?? inner.selection;
  const groupState = props.state?.groups ?? inner.groups ?? EMPTY_GROUP_STATE;
  const expandedIds = props.state?.expanded ?? inner.expanded ?? NO_IDS;

  const searchQuery = props.state?.search ?? inner.search ?? "";

  // `expanded` joins the reported state only where it means something.
  const currentState: DataTableState = {
    sorting,
    filters,
    search: searchQuery,
    pagination,
    selection,
    groups: groupState,
    ...(expandable ? { expanded: expandedIds } : null),
  };
  const latestState = useRef(currentState);
  latestState.current = currentState;
  const onStateChangeRef = useRef(props.onStateChange);
  onStateChangeRef.current = props.onStateChange;

  // A person's search or filter change asks for the result count to be announced once the
  // typing has paused and the rows have settled (WCAG 4.1.3). Initial load, paging, sorting
  // and live data updates never come through here.
  const resultsDue = useRef(false);
  const resultsTimer = useRef(0);
  const requestedSearch = useRef("");
  const [resultsTick, setResultsTick] = useState(0);
  const emit = useCallback(
    (
      change: DataTableStateChange,
      patch: Partial<DataTableState>,
      details?: DataTableStateChangeDetails,
    ) => {
      const next = { ...latestState.current, ...patch };
      latestState.current = next;
      setInner((current) => ({ ...current, ...patch }));
      if (details) onStateChangeRef.current?.(next, change, details);
      else onStateChangeRef.current?.(next, change);
      if (change === "search" || change === "filters") {
        requestedSearch.current = normalizeSearch(next.search);
        window.clearTimeout(resultsTimer.current);
        resultsDue.current = false;
        resultsTimer.current = window.setTimeout(() => {
          resultsDue.current = true;
          setResultsTick((tick) => tick + 1);
        }, RESULTS_ANNOUNCE_DELAY);
      }
    },
    [],
  );
  useEffect(() => () => window.clearTimeout(resultsTimer.current), []);

  const setSorting = useCallback(
    (updater: Updater<DataTableState["sorting"]>) => {
      const current = latestState.current;
      // A new sort order starts from the first page.
      emit("sorting", {
        sorting: functionalUpdate(updater, current.sorting),
        pagination: { ...current.pagination, pageIndex: 0 },
        ...firstGroupPages(current),
      });
    },
    [emit],
  );
  const setFilters = useCallback(
    (updater: Updater<ColumnFiltersState>) => {
      const current = latestState.current;
      // R16.7: a new filter starts from the first page.
      emit("filters", {
        filters: functionalUpdate(updater, current.filters),
        pagination: { ...current.pagination, pageIndex: 0 },
        ...firstGroupPages(current),
      });
    },
    [emit],
  );
  const setSearch = useCallback(
    (query: string) => {
      const current = latestState.current;
      if ((current.search ?? "") === query) return;
      // R16.8: a new search starts from the first page, like a filter.
      emit("search", {
        search: query,
        pagination: { ...current.pagination, pageIndex: 0 },
        ...firstGroupPages(current),
      });
    },
    [emit],
  );
  const setGroups = useCallback(
    (updater: Updater<DataTableGroupState>) =>
      emit("groups", {
        groups: functionalUpdate(
          updater,
          latestState.current.groups ?? EMPTY_GROUP_STATE,
        ),
      }),
    [emit],
  );
  const setPagination = useCallback(
    (updater: Updater<DataTableState["pagination"]>) =>
      emit("pagination", {
        pagination: functionalUpdate(updater, latestState.current.pagination),
      }),
    [emit],
  );
  const setSelection = useCallback(
    (updater: Updater<RowSelectionState>) => {
      const before = latestState.current.selection;
      const next = functionalUpdate(updater, before);
      const current = latest.current;
      emit(
        "selection",
        { selection: next },
        current.props.tree
          ? {
              unloaded: unloadedSelection(
                before,
                next,
                current.expansionRows,
                current.notFullyLoaded,
              ),
            }
          : undefined,
      );
    },
    [emit],
  );
  const setExpandedIds = useCallback(
    (ids: readonly string[]) => emit("expanded", { expanded: ids }),
    [emit],
  );

  /* ── Preferences: widths, hidden, pins, density (per table id) ────────────────── */
  const [preferences, updatePreferences] = useTablePreferences(
    id,
    props.defaultHiddenColumns,
  );
  const density = props.density ?? preferences.density ?? undefined;

  /* ── Column metadata (ids resolved the way TanStack does) ─────────────────────── */
  const baseDefinitions = useMemo(
    () =>
      columns.map((def) => {
        const columnId = columnIdOf(
          def as { id?: string; accessorKey?: unknown; header?: unknown },
        );
        const meta: DataColumnMeta =
          (def.meta as DataColumnMeta | undefined) ??
          resolveColumnMeta({
            header: typeof def.header === "string" ? def.header : columnId,
          });
        return { id: columnId, key: columnKey(columnId), meta, def };
      }),
    [columns],
  );
  const columnOrder = normaliseColumnOrder(
    baseDefinitions.map((entry) => entry.id),
    props.columnOrder ?? preferences.order ?? props.defaultColumnOrder,
  );
  const orderKey = JSON.stringify(columnOrder);
  const definitions = useMemo(() => {
    const byId = new Map(baseDefinitions.map((entry) => [entry.id, entry]));
    return (JSON.parse(orderKey) as string[]).map((id) => byId.get(id)!);
  }, [baseDefinitions, orderKey]);
  const metaById = useMemo(
    () => new Map(definitions.map((entry) => [entry.id, entry])),
    [definitions],
  );
  // The columns that are drawn: a filter-only column takes part in filtering and nothing else.
  const drawnDefinitions = useMemo(
    () => definitions.filter((entry) => !entry.meta.filterOnly),
    [definitions],
  );
  const idByKey = useMemo(
    () => new Map(definitions.map((entry) => [entry.key, entry.id])),
    [definitions],
  );

  /* ── Filters (R16.7): server-side, in the URL with the sort and page ──────────── */
  const filterController = useFilterController({
    definitions,
    filters,
    setFilters,
    filtersButton: () =>
      rootRef.current?.querySelector<HTMLElement>(".fa-dt-filters-button") ??
      null,
    locale,
    messages,
  });
  const filtered = useMemo(
    () => new Set(filters.map((filter) => filter.id)),
    [filters],
  );
  const toggles = filterToggles ?? NO_TOGGLES;
  const hasFilterBar =
    filterController.columns.length > 0 || toggles.length > 0;
  const cellFilterable = filterController.columns.some(
    (column) =>
      column.spec.kind !== "number" &&
      column.spec.kind !== "date" &&
      column.spec.kind !== "custom",
  );

  const pinnedIds = useMemo(
    () =>
      (
        preferences.pinned ??
        definitions.filter((entry) => entry.meta.pin).map((entry) => entry.id)
      ).filter((columnId) => metaById.has(columnId)),
    [preferences.pinned, definitions, metaById],
  );
  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);
  const rawHidden = props.hiddenColumns ?? preferences.hidden;
  const userHidden = useMemo(
    () =>
      new Set(
        rawHidden.filter(
          (columnId) =>
            metaById.has(columnId) &&
            metaById.get(columnId)?.meta.hideable !== false,
        ),
      ),
    [rawHidden, metaById],
  );
  const hiddenRef = useRef<readonly string[]>(rawHidden);
  hiddenRef.current = rawHidden;
  const commitHidden = useCallback(
    (updater: (current: readonly string[]) => string[]) => {
      const next = updater(hiddenRef.current);
      latest.current.props.onHiddenColumnsChange?.(next);
      if (latest.current.props.hiddenColumns === undefined) {
        updatePreferences((current) => ({ ...current, hidden: next }));
      }
    },
    [updatePreferences],
  );
  const sized = useMemo(
    () =>
      new Set(
        Object.keys(preferences.widths).filter((columnId) =>
          metaById.has(columnId),
        ),
      ),
    [preferences.widths, metaById],
  );

  /* ── Measurement (before paint, R7) ───────────────────────────────────────────── */
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pullRefresh = usePullRefresh({ scrollRef, onRefresh: props.onPullRefresh });
  const canRefresh = Boolean(props.onPullRefresh);
  const refreshRows = pullRefresh.refresh;
  const headRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const size = useElementSize(rootRef);
  const [metrics, setMetrics] = useState<Metrics>({
    rem: 16,
    gutter: 0,
    rowHeight: 48,
    button: 32,
    toolGap: 4,
    bodyHeight: 0,
  });

  const measureMetrics = useCallback(() => {
    const scroller = scrollRef.current;
    const probe = probeRef.current;
    const rem = remPx();
    const next: Metrics = {
      rem,
      gutter: scroller ? scroller.offsetWidth - scroller.clientWidth : 0,
      rowHeight: probe?.offsetHeight || rem * 3,
      button: probe?.offsetWidth || rem * 2,
      toolGap:
        (probe && Number.parseFloat(getComputedStyle(probe).columnGap)) ||
        rem * TRAIL_GAP,
      bodyHeight: scroller?.clientHeight ?? 0,
    };
    setMetrics((current) =>
      current.rem === next.rem &&
      current.gutter === next.gutter &&
      current.rowHeight === next.rowHeight &&
      current.button === next.button &&
      current.toolGap === next.toolGap &&
      current.bodyHeight === next.bodyHeight
        ? current
        : next,
    );
  }, []);
  // Re-measured when the table resizes, its density changes or a toolbar comes or goes —
  // not on every render (a toolbar is usually new JSX each time) — and whenever the body's
  // scroller changes size for another reason (filter chips wrapping, the footer).
  const hasToolbar = Boolean(toolbar);
  useLayoutEffect(measureMetrics, [
    measureMetrics,
    size.width,
    size.height,
    density,
    hasToolbar,
  ]);
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    return observeElementSize(scroller, () => flushSync(measureMetrics));
  }, [measureMetrics]);

  const measured = size.width > 0;
  const widthRem = size.width / metrics.rem;
  const heightRem = size.height / metrics.rem;
  const mode =
    view !== "auto"
      ? view
      : measured && widthRem < cardBreakpoint
        ? "cards"
        : "table";
  // A reorder moves along one column, so a reorderable table stays in one.
  const plainCards = cardVariant === "plain";
  const cardGrid =
    !reorderable && !plainCards && cardMinWidth !== undefined;
  const compactFooter =
    height === "fill" && measured && heightRem < COMPACT_HEIGHT;
  const statusOnly =
    height === "fill" && measured && heightRem < STATUS_ONLY_HEIGHT;

  /* ── Container-aware column layout (R16.2) ────────────────────────────────────── */
  const layoutColumns = useMemo<LayoutColumn[]>(
    () =>
      orderColumns(
        drawnDefinitions,
        drawnDefinitions
          .filter((entry) => pinnedSet.has(entry.id))
          .map((entry) => entry.id),
      ).map((entry) => ({
        id: entry.id,
        priority: entry.meta.priority,
        width: preferences.widths[entry.id] ?? entry.meta.width,
        minWidth: entry.meta.minWidth,
        maxWidth: entry.meta.maxWidth,
        pinned: pinnedSet.has(entry.id),
        fixed: preferences.widths[entry.id] !== undefined,
        userHidden: userHidden.has(entry.id),
        grow: entry.meta.grow,
      })),
    [drawnDefinitions, pinnedIds, pinnedSet, preferences.widths, userHidden],
  );

  // Freeze the column set while a resize drag is in progress; recompute on release.
  const buttonRem = metrics.button / metrics.rem;
  const toolGapRem = metrics.toolGap / metrics.rem;
  const trailWidth = (buttons: number) =>
    buttons * buttonRem + (buttons - 1) * toolGapRem + TRAIL_PAD;
  const contentWidth = measured
    ? (size.width - metrics.gutter) / metrics.rem
    : 0;
  const chrome =
    (selectable ? SELECT_WIDTH : 0) + (reorderable ? GRIP_WIDTH : 0);
  const compactTools = props.toolbarMode === "compact";
  const headerButtons = compactTools && search && search.placement !== "external" && mode === "table" ? 2 : 1;
  const layout = useMemo(() => {
    const first = computeColumnLayout(
      layoutColumns,
      contentWidth - chrome - trailWidth(headerButtons),
    );
    if (headerButtons === 2 || (!first.autoHidden.length && !userHidden.size))
      return { ...first, trailButtons: headerButtons };
    return {
      ...computeColumnLayout(
        layoutColumns,
        contentWidth - chrome - trailWidth(2),
      ),
      trailButtons: 2,
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- trailWidth is derived from buttonRem and toolGapRem
  }, [layoutColumns, contentWidth, chrome, buttonRem, toolGapRem, userHidden, headerButtons]);

  const visibleColumns = useMemo(
    () => columnInfos(layout.visible, metaById, pinnedSet),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- keyed by the id lists
    [layout.visible.join("\u0000"), metaById, pinnedSet],
  );
  const hiddenColumns = useMemo(
    () =>
      columnInfos(
        layoutColumns
          .filter(
            (column) =>
              userHidden.has(column.id) ||
              layout.autoHidden.includes(column.id),
          )
          .map((column) => column.id),
        metaById,
        new Set(),
      ),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- keyed by the id lists
    [layoutColumns, layout.autoHidden.join("\u0000"), userHidden, metaById],
  );
  const cardColumns = useMemo(
    () =>
      columnInfos(
        orderColumns(
          drawnDefinitions,
          drawnDefinitions
            .filter((entry) => pinnedSet.has(entry.id))
            .map((entry) => entry.id),
        ).map((entry) => entry.id),
        metaById,
        new Set(),
      ),
    [drawnDefinitions, pinnedIds, metaById],
  );
  // Each card's own width decides: in a grid that can be far less than the table's.
  const inlineStatus =
    measured &&
    Math.min(widthRem, cardGrid ? cardMinWidth : Infinity) <
      CARD_INLINE_STATUS_REM;
  const cards = useMemo(
    () =>
      plainCards
        ? plainLayout(cardColumns, userHidden)
        : cardLayout(cardColumns, userHidden, { inlineStatus }),
    [cardColumns, userHidden, inlineStatus, plainCards],
  );

  const detailRem = detailHeight(
    hiddenColumns.length,
    contentWidth - chrome - trailWidth(layout.trailButtons) - DETAIL_INLINE_PAD,
    DETAIL,
  );

  const headerMaxHeightRem = headerRotateMaxHeightRem(props.headerRotate);
  const headerAngles = useMemo(() => {
    const map = new Map<string, number>();
    const widthById = new Map(
      layoutColumns.map((column) => [column.id, column.width]),
    );
    visibleColumns.forEach((column, index) => {
      const angle = resolveHeaderAngle(
        {
          id: column.id,
          label: column.meta.label,
          index,
          meta: column.meta,
          pinned: column.pinned,
          width: widthById.get(column.id) ?? column.meta.width,
        },
        props.headerRotate,
      );
      if (angle !== null) map.set(column.id, angle);
    });
    return map;
  }, [visibleColumns, layoutColumns, props.headerRotate]);
  const hasRotatedHeaders = mode === "table" && headerAngles.size > 0;
  const hasColumnGroups =
    mode === "table" && visibleColumns.some((column) => Boolean(column.meta.group));
  const summaryRows = useMemo(
    () =>
      mode === "table"
        ? resolveSummaryRows(visibleColumns, props.footerRows)
        : [],
    [mode, visibleColumns, props.footerRows],
  );
  const headerRowCount = hasColumnGroups ? 2 : 1;
  const headerAnglesKey = useMemo(
    () =>
      visibleColumns
        .map((column) => {
          const angle = headerAngles.get(column.id);
          return angle !== undefined
            ? `${column.id}:${angle}:${column.meta.label}`
            : column.id;
        })
        .join("\u0000"),
    [visibleColumns, headerAngles],
  );

  const rootVars = useMemo(() => {
    const vars: Record<string, string> = columnVars(
      layoutColumns,
      layout.visible,
      {
        selectWidth: selectable || reorderable ? "var(--fa-dt-lead-w)" : null,
      },
    );
    const mins = layout.visible.map(
      (columnId) => `var(${cssVar.min(columnKey(columnId))})`,
    );
    vars["--fa-dt-min-w"] =
      `calc(${[...(selectable || reorderable ? ["var(--fa-dt-lead-w)"] : []), ...(hasRotatedHeaders ? ["var(--_head-overhang-start, 0px)"] : []), ...mins, hasRotatedHeaders ? "max(var(--fa-dt-trail-w), var(--_head-overhang-end, 0px))" : "var(--fa-dt-trail-w)"].join(" + ")})`;
    vars["--fa-dt-detail-h"] = `${detailRem}rem`;
    return vars as CSSProperties;
  }, [
    layoutColumns,
    layout.visible,
    selectable,
    reorderable,
    detailRem,
    hasRotatedHeaders,
  ]);

  /* ── Live rows (R9.4) ─────────────────────────────────────────────────────────── */
  // A new sort, filter or page is a new result that starts at the top. Collapsing a group or
  // "Show more" is a new result too (its rows are not live arrivals), but keeps the scroll.
  const queryKey = stableKey([
    sorting,
    filters,
    searchQuery,
    pagination,
    props.queryKey ?? null,
  ]);
  const resultKey = grouping ? stableKey([queryKey, groupState]) : queryKey;
  const isScrolledAway = useCallback(
    () => (scrollRef.current?.scrollTop ?? 0) > metrics.rowHeight / 2,
    [metrics.rowHeight],
  );
  const liveRows = useLiveRows({
    rows,
    getRowId,
    queryKey: resultKey,
    live,
    isScrolledAway,
    appending: Boolean(infinite),
  });
  // A move the host has not reflected in `rows` yet shows on top of them (optimistic display).
  const [shownMove, setShownMove] = useState<ShownMove | null>(null);
  const moveActive =
    shownMove !== null &&
    (shownMove.status === "pending" || shownMove.source === rows);
  // TanStack rebuilds its rows when `data` changes, so a new `getSubRows` (children kept
  // outside `rows`) has to arrive as new data.
  const getSubRows = tree?.getSubRows;
  const data = useMemo(() => {
    const rows = (
      moveActive && shownMove
        ? applyMove(liveRows.rows, getRowId, shownMove)
        : liveRows.rows
    ) as T[];
    return getSubRows ? [...rows] : rows;
  }, [liveRows.rows, moveActive, shownMove, getRowId, getSubRows]);

  /* ── TanStack Table v9 ────────────────────────────────────────────────────────── */
  const getRowIdRef = useRef(getRowId);
  getRowIdRef.current = getRowId;
  const stableGetRowId = useCallback((row: T) => getRowIdRef.current(row), []);

  const columnVisibility = useMemo<ColumnVisibilityState>(
    () =>
      Object.fromEntries(
        [
          ...layout.autoHidden,
          ...userHidden,
          ...definitions.filter((entry) => entry.meta.filterOnly).map((entry) => entry.id),
        ].map((columnId) => [columnId, false]),
      ),
    [layout.autoHidden, userHidden, definitions],
  );
  const columnPinning = useMemo<ColumnPinningState>(
    () => ({ start: pinnedIds, end: [] }),
    [pinnedIds],
  );
  const columnSizing = preferences.widths as ColumnSizingState;

  const table = useTable({
    features: dataTableFeatures,
    columns: columns as DataTableColumn<T>[],
    data,
    getRowId: stableGetRowId,
    ...(getSubRows
      ? { getSubRows: (row: T) => (getSubRows(row) ?? undefined) as T[] | undefined }
      : null),
    rowCount: rowCount ?? data.length,
    manualSorting: true,
    manualFiltering: true,
    manualPagination: true,
    enableMultiSort: true,
    enableRowSelection: selectable,
    state: {
      sorting,
      columnFilters: filters,
      pagination,
      rowSelection: selection,
      columnVisibility,
      columnPinning,
      columnSizing,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setFilters,
    onPaginationChange: setPagination,
    onRowSelectionChange: setSelection,
    onColumnVisibilityChange: (updater) => {
      const next = functionalUpdate(updater, columnVisibility);
      updatePreferences((current) => ({
        ...current,
        hidden: Object.keys(next).filter(
          (columnId) =>
            next[columnId] === false &&
            !layout.autoHidden.includes(columnId) &&
            !metaById.get(columnId)?.meta.filterOnly,
        ),
      }));
    },
    onColumnPinningChange: (updater) => {
      const next = functionalUpdate(updater, columnPinning);
      updatePreferences((current) => ({ ...current, pinned: next.start }));
    },
    onColumnSizingChange: (updater) => {
      const next = functionalUpdate(updater, columnSizing);
      updatePreferences((current) => ({ ...current, widths: { ...next } }));
    },
  });

  const pageRows = table.getRowModel().rows;

  /* ── Grouping: headers, rows and "Show more" lines in display order ───────────── */
  const groupPageSize = grouping?.pageSize ?? DEFAULT_GROUP_PAGE_SIZE;
  const groupOfRef = useRef(grouping?.groupOf);
  groupOfRef.current = grouping?.groupOf;
  const groupedLines = useMemo(
    () =>
      grouping
        ? groupItems(
            pageRows as readonly TableRow[],
            (row) => groupOfRef.current?.(row.original as T) ?? "",
            grouping.groups,
            groupState,
            groupPageSize,
          )
        : null,
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- groupOf is read through a ref; the groups and state are the identity
    [pageRows, grouping?.groups, groupState, groupPageSize, Boolean(grouping)],
  );

  /* ── Expansion: which rows are open, and the lines they add ───────────────────── */
  const expansionRef = useRef({ tree, canExpandRow: props.canExpandRow });
  expansionRef.current = { tree, canExpandRow: props.canExpandRow };
  const expandedSet = useMemo(() => new Set(expandedIds), [expandedIds]);
  // A filtered result opens its branches without touching `expanded`; what a person closes in
  // it stays closed until the query changes.
  const filtering = filters.length > 0 || searchQuery !== "";
  const revealMatches = Boolean(tree) && filtering && tree?.openMatches !== false;
  const filterKey = stableKey([filters, searchQuery]);
  const [closedInResult, setClosedInResult] = useState({
    key: filterKey,
    ids: new Set<string>() as ReadonlySet<string>,
  });
  const closedIds =
    closedInResult.key === filterKey ? closedInResult.ids : EMPTY_SET;
  const hasPanel = useCallback(
    (row: TableRow) =>
      Boolean(renderRowDetail) &&
      (expansionRef.current.canExpandRow?.(row.original as T) ?? true),
    [renderRowDetail],
  );
  const flatRows = tree ? table.getCoreRowModel().flatRows : pageRows;
  const getLabelRef = useRef<(row: T) => string>(() => "");
  const childLoads = useChildLoads<T>({
    tree,
    resultKey: stableKey([filters, searchQuery, sorting, props.queryKey ?? null]),
    getLabel: (row) => getLabelRef.current(row),
    messages,
  });
  const { finished: childrenFinished } = childLoads;
  const childState = useCallback(
    (row: TableRow): ChildState => {
      const current = expansionRef.current.tree;
      const original = row.original as T;
      const loaded = current?.getSubRows(original);
      const total = current?.getChildCount?.(original);
      const hasMore = current?.hasMoreChildren?.(original) ?? false;
      const unloaded =
        (loaded === undefined || loaded === null) &&
        !childrenFinished.has(row.id) &&
        (current?.hasChildren?.(original) ?? (total ?? 0) > 0);
      return {
        unloaded,
        total,
        more:
          !unloaded &&
          (hasMore || (total !== undefined && total > row.subRows.length)),
      };
    },
    [childrenFinished],
  );
  const isOpen = useCallback(
    (row: TableRow) =>
      !closedIds.has(row.id) &&
      (expandedSet.has(row.id) || (revealMatches && row.subRows.length > 0)),
    [closedIds, expandedSet, revealMatches],
  );
  const canOpen = useCallback(
    (row: TableRow) => {
      if (hasPanel(row) || row.subRows.length > 0) return true;
      return expansionRef.current.tree ? childState(row).unloaded : false;
    },
    [hasPanel, childState],
  );
  const firstTopRow = cursor || grouping ? 1 : pagination.pageIndex * pagination.pageSize + 1;
  const topSetSize =
    rowCount ?? (cursor || infinite?.hasMore ? -1 : data.length);
  const lines = useMemo<readonly Line[] | null>(() => {
    if (!expandable) return groupedLines as unknown as Line[] | null;
    const plan: ExpansionPlan<TableRow> = {
      isOpen: (row) => isOpen(row) && canOpen(row),
      hasPanel,
      childState: expansionRef.current.tree ? childState : undefined,
    };
    return expansionLines(
      groupedLines ??
        (pageRows as readonly TableRow[]).map((row) => ({
          kind: "row" as const,
          key: row.id,
          row,
          group: "",
        })),
      plan,
      { first: firstTopRow, setSize: topSetSize },
    );
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `tree` is read through a ref; its getSubRows reaches here through `pageRows`
  }, [
    expandable,
    groupedLines,
    pageRows,
    isOpen,
    canOpen,
    hasPanel,
    childState,
    firstTopRow,
    topSetSize,
    Boolean(tree),
  ]);
  const order = useMemo(
    () =>
      lines
        ? lines.flatMap((line) => (line.kind === "row" ? [line.row.id] : []))
        : pageRows.map((row) => row.id),
    [lines, pageRows],
  );
  // Select all and ranges pass over rows that are only the path to a match.
  const selectOrder = useMemo(() => {
    const isContext = tree?.isContext;
    if (!isContext || !lines) return order;
    return lines.flatMap((line) =>
      line.kind === "row" && !isContext(line.row.original as T)
        ? [line.row.id]
        : [],
    );
  }, [order, lines, tree?.isContext]);
  const lineCount = lines ? lines.length : pageRows.length;
  const groupTotal = useMemo(
    () =>
      grouping
        ? grouping.groups.reduce(
            (sum, group) => sum + Math.max(0, group.count),
            0,
          )
        : 0,
    [grouping],
  );
  const rowsById = useMemo(
    () => new Map(flatRows.map((row) => [row.id, row.original])),
    [flatRows],
  );
  const rowLevels = useRef(new Map<string, number>());
  const expansionRows = useMemo(() => {
    const byId = new Map<string, TableRow>();
    if (!expandable) return byId;
    for (const row of flatRows as readonly TableRow[]) {
      byId.set(row.id, row);
      rowLevels.current.set(row.id, row.depth + 1);
    }
    return byId;
  }, [flatRows, expandable]);
  const notFullyLoaded = useCallback(
    (row: TableRow) => {
      const state = childState(row);
      return state.unloaded || state.more;
    },
    [childState],
  );

  /* ── Selection: ids across pages; targets cached so bulk actions see every row ─── */
  const selectionCache = useRef(new Map<string, T>());
  const selectedTargets = useMemo(() => {
    const cache = selectionCache.current;
    for (const [rowId, row] of rowsById)
      if (selection[rowId]) cache.set(rowId, row);
    for (const rowId of cache.keys())
      if (!selection[rowId]) cache.delete(rowId);
    return Object.keys(selection)
      .filter((rowId) => selection[rowId])
      .flatMap((rowId) => {
        const row = cache.get(rowId);
        return row ? [row] : [];
      });
  }, [selection, rowsById]);
  const selected = selectedCount(selection);
  const anchor = useRef<string | null>(null);

  /* ── Expansion, active row, menus ─────────────────────────────────────────────── */
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [expandAll, setExpandAll] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const active = Math.min(activeIndex, Math.max(0, lineCount - 1));
  const focusRequest = useRef<number | null>(null);
  /** The element of a body line, not of a table nested in a detail panel. */
  const lineElement = useCallback((index: number) => {
    const scroller = scrollRef.current;
    if (!scroller) return null;
    for (const element of scroller.querySelectorAll<HTMLElement>(
      `[data-index="${index}"]`,
    ))
      if (element.closest(".fa-dt-scroll") === scroller) return element;
    return null;
  }, []);
  const virtualizerRef = useRef<Virtualizer<HTMLDivElement, Element> | null>(
    null,
  );
  const [rowMenu] = useState(() => MenuPrimitive.createHandle<string>());
  const [columnMenu] = useState(() => MenuPrimitive.createHandle<string>());
  const [contextContent, setContextContent] = useState<MenuContent<T> | null>(
    null,
  );
  const noun = props.noun ?? { one: m.row, other: m.rows };
  const loadMore = useLoadMore({
    infinite,
    resultKey,
    loaded: data.length,
    refetching,
    failedMessage: m.loadMoreFailed(noun.other),
  });

  /* ── Search (R16.8): the toolbar field, `/` to focus it ───────────────────────── */
  const searchHandle = useRef<SearchHandle | null>(null);
  const keymap = useContext(KeymapContext);
  const platform = usePlatform();
  const searchBinding = useMemo<ToolbarSearchBinding | undefined>(
    () =>
      search
        ? {
            value: searchQuery,
            onChange: setSearch,
            label: m.searchRows(noun.other),
            placeholder: search.placeholder ?? m.searchRows(noun.other),
            handle: searchHandle,
            shortcut: search.shortcut,
            keymapId: search.keymapId,
          }
        : undefined,
    [search, searchQuery, setSearch, noun.other, m],
  );
  // An external field (useDataTableSearch) takes the binding instead of the toolbar.
  const externalSearch = search?.placement === "external";
  const toolbarSearch = externalSearch ? undefined : searchBinding;
  const searchController = externalSearch ? search?.controller : undefined;
  useLayoutEffect(() => {
    if (searchBinding) searchController?.connect(searchBinding);
  }, [searchController, searchBinding]);
  useLayoutEffect(
    () => () => searchController?.connect(null),
    [searchController],
  );
  const focusSearch = (options?: { open?: boolean }) =>
    externalSearch
      ? searchController?.focus()
      : searchHandle.current?.focus(options);
  const searchKeys = Boolean(toolbarSearch || searchController);
  const searching = Boolean(search) && searchQuery !== "";

  /* ── Active filters: chips beside the toolbar, on their own line, or a count ───── */
  const coarse = useMediaQuery("(pointer: coarse)");
  const phoneWide = measured && widthRem < PHONE_REM;
  const filterLine =
    (props.activeFilters ?? (phoneWide ? "line" : "count")) === "line";
  const chipKeys = useMemo(
    () => [
      ...(searching ? ["search"] : []),
      ...filterController.active.map((filter) => `filter:${filter.column.id}`),
      ...toggles
        .filter((toggle) => toggle.checked)
        .map((toggle) => `toggle:${toggle.id}`),
    ],
    [searching, filterController.active, toggles],
  );
  const keepChipFocus = useChipRemoval(chipKeys, rootRef);
  const removeChip = useCallback<RemoveChip>(
    (button, run) =>
      keepChipFocus(button, () => {
        run();
        // A toggle's state is the host's, so its removal does not return to the first page itself.
        if (latestState.current.pagination.pageIndex > 0)
          setPagination((current) => ({ ...current, pageIndex: 0 }));
      }),
    [keepChipFocus, setPagination],
  );

  /* ── Reordering: why it is unavailable, and each row's grip ───────────────────── */
  const hasOpen = Boolean(expandable && lines && hasOpenLines(lines));
  // A gesture holds line indexes: new rows or a row opening end it.
  const reorderKey = useMemo(() => ({}), [data, expandedSet]);
  const reorderReason = reorder
    ? reorderUnavailable(
        {
          disabled: reorder.disabled,
          sorted: sorting.length > 0,
          searched: searching,
          filtered:
            filters.length > 0 || toggles.some((toggle) => toggle.checked),
          grouped: Boolean(grouping) && !reorder.withinGroups,
          paged:
            !grouping &&
            !reorder.withinPage &&
            (Boolean(cursor) ||
              Boolean(infinite?.hasMore) ||
              pagination.pageIndex > 0 ||
              (rowCount !== undefined && rowCount > rows.length)),
          held: liveRows.pending > 0,
          saving: shownMove?.status === "pending",
          expanded: hasOpen,
        },
        m,
      )
    : null;
  const canReorder = reorder?.canReorder;
  const lockedReason = reorder?.lockedReason;
  const reasonOf = useCallback(
    (row: T) =>
      reorderReason ??
      (canReorder && !canReorder(row)
        ? lockedReason?.(row) || m.lockedRow
        : ""),
    [reorderReason, canReorder, lockedReason, m],
  );
  const gripOf = useMemo(
    () =>
      reorderable
        ? (row: Row<DataTableFeatures, T>) => reasonOf(row.original)
        : undefined,
    [reorderable, reasonOf],
  );
  const onRootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!searchKeys || event.defaultPrevented || keymapClaims(event.nativeEvent))
      return;
    const keymapId = search?.keymapId;
    if (keymapId && keymap?.has(keymapId)) return;
    const fallback = search?.shortcut === false ? [] : [search?.shortcut ?? "/"];
    const keys =
      keymapId && keymap
        ? keymap.bindingFor(keymapId, fallback).keys
        : fallback;
    if (
      !keys.some(
        (key) => !isChord(key) && matchesShortcut(event.nativeEvent, key, platform),
      )
    )
      return;
    // Only from inside the table (not a portalled menu or popover), and never while typing.
    const target = event.target;
    if (
      !(target instanceof HTMLElement) ||
      !event.currentTarget.contains(target) ||
      target.closest("input, textarea, select, [contenteditable='true']")
    )
      return;
    event.preventDefault();
    focusSearch();
  };

  const getLabel = useMemo(() => {
    if (props.getRowLabel) return props.getRowLabel;
    const first = definitions[0]?.def as
      | {
          accessorFn?: (row: T, index: number) => unknown;
          accessorKey?: string;
        }
      | undefined;
    return (row: T) => {
      const value = first?.accessorFn
        ? first.accessorFn(row, 0)
        : first?.accessorKey
          ? (row as Record<string, unknown>)[first.accessorKey]
          : undefined;
      return value === undefined || value === null
        ? getRowIdRef.current(row)
        : String(value);
    };
  }, [props.getRowLabel, definitions]);

  getLabelRef.current = getLabel;

  /* ── Everything the stable controllers read ───────────────────────────────────── */
  const latestValues = {
    props,
    order,
    selectOrder,
    lines,
    lineCount,
    rowsById,
    selection,
    selectedTargets,
    layout,
    table,
    metaById,
    getLabel,
    filterController,
    reasonOf,
    mode,
    rowHeight: metrics.rowHeight,
    data,
    active,
    reorderKey,
    isOpen,
    expansionRows,
    notFullyLoaded,
    revealMatches,
    closedIds,
    childLoads,
    filterKey,
  };
  const latest = useRef(latestValues);
  latest.current = latestValues;

  /** The row's actions: its own set (`getRowActions`), else the table's. */
  const actionsOf = useCallback((row: T) => {
    const current = latest.current.props;
    return current.getRowActions ? current.getRowActions(row) : current.actions;
  }, []);
  const hasActions = Boolean(actions || getRowActions);
  // Rows are memoised on their data; when a row-level renderer changes (permissions arrive, a
  // new wrapper) every row must redraw. Keep these props stable between renders.
  const rowRevision = useMemo(
    () => ({}),
    [actions, getRowActions, renderRowActions, props.rowWrapper],
  );

  // Menus and the bulk bar run actions with the shared runner (confirm → run → toast);
  // `onAction` replaces it. Stable, so an inline `onAction` never re-renders a menu.
  const callOnAction = useCallback(
    (
      action: ResolvedAction<T>,
      targets: readonly T[],
      surface: ActionSurface,
    ) => latest.current.props.onAction?.(action, targets, surface),
    [],
  );
  const onRun = props.onAction ? callOnAction : undefined;

  const focusRow = useCallback((index: number) => {
    const count = latest.current.lineCount;
    if (!count) return;
    const next = Math.min(Math.max(index, 0), count - 1);
    setActiveIndex(next);
    focusRequest.current = next;
    const virtualizer = virtualizerRef.current;
    // A panel taller than the view shows its start, where its content begins.
    const tall =
      latest.current.lines?.[next]?.kind === "detail" &&
      (virtualizer?.measurementsCache[next]?.size ?? 0) >
        (scrollRef.current?.clientHeight ?? Number.POSITIVE_INFINITY);
    virtualizer?.scrollToIndex(next, { align: tall ? "start" : "auto" });
    // Already the active line: nothing will commit, so the effect below would not run.
    if (latest.current.active === next) {
      focusRequest.current = null;
      lineElement(next)?.focus({ preventScroll: true });
    }
  }, [lineElement]);

  useLayoutEffect(() => {
    if (focusRequest.current === null) return;
    const target = lineElement(focusRequest.current);
    focusRequest.current = null;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({
      block:
        target.dataset.item === "detail" &&
        target.offsetHeight > (scrollRef.current?.clientHeight ?? 0)
          ? "start"
          : "nearest",
    });
  });

  // The roving tab stop follows its line when lines come and go above it. If the line itself
  // went, a parent having closed, it passes to what remains: focus too, if it was there (R20.3).
  const shownKeys = useRef<readonly string[]>([]);
  const focusInside = useRef(false);
  if (expandable && scrollRef.current)
    focusInside.current = scrollRef.current.contains(document.activeElement);
  useLayoutEffect(() => {
    if (!expandable || !lines) return;
    const before = shownKeys.current;
    const keys = lines.map(lineKeyOf);
    shownKeys.current = keys;
    if (!before.length || before[activeIndex] === keys[activeIndex]) return;
    const next = survivingLine(
      before,
      activeIndex,
      new Map(keys.map((key, index) => [key, index])),
    );
    if (next < 0) return;
    setActiveIndex(next);
    const body = !document.activeElement || document.activeElement === document.body;
    if (focusInside.current && body) focusRequest.current = next;
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- runs when the lines change; the index it reads is the one they replaced
  }, [lines, expandable]);

  // "Show more" under a parent: its first new row takes the line's place, and focus goes there.
  const focusAfterChildren = useRef<{ index: number; key: string } | null>(null);
  useLayoutEffect(() => {
    const pending = focusAfterChildren.current;
    if (!pending || !lines) return;
    const line = lines[pending.index];
    if (line && lineKeyOf(line) === pending.key) return;
    focusAfterChildren.current = null;
    if (line?.kind !== "row") return;
    setActiveIndex(pending.index);
    focusRequest.current = pending.index;
  }, [lines]);

  // "Show more" from a focused line: once the group's next rows arrive, focus moves to the
  // first of them (it takes the line's place), so the keyboard carries on where it was.
  const focusAfterMore = useRef<{ index: number; group: string } | null>(null);
  useLayoutEffect(() => {
    const pending = focusAfterMore.current;
    if (!pending || !lines) return;
    const line = lines[pending.index];
    if (line?.kind === "more" && line.group.id === pending.group) return;
    focusAfterMore.current = null;
    if (
      line?.kind === "row" &&
      scrollRef.current?.contains(document.activeElement ?? null) === false &&
      document.activeElement !== document.body
    )
      return;
    if (line?.kind !== "row") return;
    // The line is the active one already (showMore made it so), so it is drawn: focus it now.
    const target = lineElement(pending.index);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  }, [lines]);

  const toggleRow = useCallback(
    (rowId: string, value: boolean, shift: boolean) => {
      const current = latest.current;
      if (shift && anchor.current)
        setSelection(
          selectRange(
            current.selection,
            current.selectOrder,
            anchor.current,
            rowId,
            value,
          ),
        );
      else setSelection(toggleOne(current.selection, rowId, value));
      anchor.current = rowId;
    },
    [setSelection],
  );

  /* ── Reordering: lift, move, drop (pointer and keyboard) ─────────────────────── */
  const announcerRef = useRef<HTMLDivElement>(null);
  const reorderRef = useRef<ActiveReorder | null>(null);
  const moveToken = useRef(0);
  const [gripTooltip] = useState(() => TooltipPrimitive.createHandle<string>());

  /** Say it in the live region; the same message twice is still announced. */
  const announce = useCallback((message: string) => {
    const region = announcerRef.current;
    if (!region) return;
    region.textContent =
      region.textContent === message ? `${message}\u00a0` : message;
  }, []);

  /** Everything a lift needs, the reason it cannot happen, or null (the row is gone). */
  const prepareLift = useCallback((rowId: string): Lift | string | null => {
    const current = latest.current;
    const row = current.rowsById.get(rowId);
    const root = rootRef.current;
    const scroller = scrollRef.current;
    if (row === undefined || !root || !scroller) return null;
    const reason = current.reasonOf(row);
    if (reason) return reason;
    const lines = current.lines;
    const line = lines
      ? lines.findIndex(
          (entry) => entry.kind === "row" && entry.row.id === rowId,
        )
      : current.order.indexOf(rowId);
    if (line < 0) return null;
    let first = 0;
    let last = current.lineCount - 1;
    let group: Lift["group"];
    const entry = lines?.[line];
    if (current.props.grouping && lines && entry?.kind === "row") {
      const inGroup = (index: number) => {
        const other = lines[index];
        return other?.kind === "row" && other.group === entry.group;
      };
      first = line;
      last = line;
      while (inGroup(first - 1)) first--;
      while (inGroup(last + 1)) last++;
      const found = current.props.grouping?.groups.find(
        (candidate) => candidate.id === entry.group,
      );
      group = { id: entry.group, label: found?.label ?? entry.group };
    }
    const cards = current.mode === "cards";
    const container = scroller.querySelector<HTMLElement>(
      cards ? ".fa-dt-cards" : ".fa-dt-rows",
    );
    const element = container?.querySelector<HTMLElement>(
      `:scope > [data-item="row"][data-index="${line}"]`,
    );
    if (!container || !element) return null;
    let measure: Lift["measure"];
    let gap = 0;
    if (cards) {
      const boxes = new Map<number, LineBox>();
      for (const child of container.children)
        if (child instanceof HTMLElement && child.dataset.index !== undefined)
          boxes.set(Number(child.dataset.index), {
            start: child.offsetTop,
            size: child.offsetHeight,
          });
      measure = (index) => boxes.get(index) ?? { start: 0, size: 0 };
      gap = Number.parseFloat(getComputedStyle(container).rowGap) || 0;
    } else {
      const height = current.rowHeight;
      measure = (index) => {
        const item = virtualizerRef.current?.measurementsCache[index];
        return item
          ? { start: item.start, size: item.size }
          : { start: index * height, size: height };
      };
    }
    return {
      rowId,
      label: current.getLabel(row),
      line,
      first,
      last,
      group,
      root,
      container,
      element,
      measure,
      gap,
    };
  }, []);

  const positionOf = (lift: Lift, line: number) =>
    m.reorderPosition(
      { position: line - lift.first + 1, count: lift.last - lift.first + 1, group: lift.group?.label },
    );

  /** Report the move to the host and show it at once; a rejected promise reverts it. */
  const commitMove = useCallback(
    (lift: Lift, target: number, source: DataTableRowMove<T>["source"]) => {
      const current = latest.current;
      const position = positionOf(lift, target);
      if (target === lift.line) {
        announce(reorderMessages.dropped(lift.label, position));
        return;
      }
      const hostRows = current.props.rows;
      const idOf = getRowIdRef.current;
      const targetLine = current.lines?.[target];
      const targetId = current.lines
        ? targetLine?.kind === "row"
          ? targetLine.row.id
          : undefined
        : current.order[target];
      const from = hostRows.findIndex((row) => idOf(row) === lift.rowId);
      const to = hostRows.findIndex((row) => idOf(row) === targetId);
      const moved = hostRows[from];
      if (from < 0 || to < 0 || moved === undefined) return;
      const nextRows = moveRow(hostRows, from, to);
      const groupOf = current.props.grouping?.groupOf;
      const neighbour = (row: T | undefined) =>
        row !== undefined &&
        (!lift.group || !groupOf || groupOf(row) === lift.group.id)
          ? idOf(row)
          : null;
      const move: DataTableRowMove<T> = {
        row: moved,
        rowId: lift.rowId,
        from,
        to,
        previousId: neighbour(nextRows[to - 1]),
        nextId: neighbour(nextRows[to + 1]),
        rows: nextRows,
        group: lift.group?.id,
        source,
      };
      const token = ++moveToken.current;
      let result: unknown;
      flushSync(() => {
        result = current.props.reorder?.onReorder(move);
        setShownMove({
          rowId: move.rowId,
          previousId: move.previousId,
          nextId: move.nextId,
          source: hostRows,
          status: isThenable(result) ? "pending" : "settled",
          token,
        });
        setActiveIndex(target);
      });
      announce(reorderMessages.dropped(lift.label, position));
      if (!isThenable(result)) return;
      result.then(
        () =>
          setShownMove((shown) =>
            shown?.token === token ? { ...shown, status: "settled" } : shown,
          ),
        (error: unknown) => {
          flushSync(() => {
            setShownMove((shown) => (shown?.token === token ? null : shown));
            setActiveIndex(lift.line);
          });
          const reason = error instanceof Error ? error.message : undefined;
          announce(
            reorderMessages.failed({ label: lift.label, position: positionOf(lift, lift.line), reason }),
          );
          const onError = latest.current.props.reorder?.onError;
          if (onError) onError(error, move);
          else
            toast.danger(m.rowNotMoved(lift.label), {
              description: reason || m.orderNotSaved,
            });
          const element = lineElement(lift.line);
          if (element?.dataset.item === "row") {
            element.setAttribute("data-reorder-failed", "");
            element.addEventListener(
              "animationend",
              () => element.removeAttribute("data-reorder-failed"),
              { once: true },
            );
          }
        },
      );
    },
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- positionOf is pure; everything else is read through refs
    [announce, lineElement, m],
  );

  const gripController = useMemo<GripController>(
    () => ({
      tooltip: gripTooltip,
      hint: reorderMessages.hint,
      helpId: `${domId}-reorder-help`,
      idBase: `${domId}-reorder-why`,
      pointerDown: (rowId, event) => {
        if (reorderRef.current) return;
        const lift = prepareLift(rowId);
        if (!lift || typeof lift === "string" || !scrollRef.current) return;
        const drag = startPointerReorder(event.nativeEvent, {
          ...lift,
          from: lift.line,
          handle: event.currentTarget,
          scroller: scrollRef.current,
          onStart: () => {
            setActiveIndex(lift.line);
            announce(
              reorderMessages.lifted({ label: lift.label, position: positionOf(lift, lift.line), pointer: true }),
            );
          },
          onTarget: (target) =>
            announce(
              reorderMessages.moved(lift.label, positionOf(lift, target)),
            ),
          onDrop: (target) => {
            reorderRef.current = null;
            commitMove(lift, target, "pointer");
          },
          onCancel: () => {
            if (reorderRef.current?.kind !== "pointer") return;
            reorderRef.current = null;
            announce(
              reorderMessages.cancelled(
                lift.label,
                positionOf(lift, lift.line),
              ),
            );
          },
        });
        if (drag)
          reorderRef.current = {
            kind: "pointer",
            rowId,
            key: latest.current.reorderKey,
            drag,
          };
      },
      keyDown: (rowId, event) => {
        const active =
          reorderRef.current?.kind === "keyboard" &&
          reorderRef.current.rowId === rowId
            ? reorderRef.current
            : null;
        const key = event.key;
        if (!active) {
          const lifting = key === " " || key === "Enter";
          const quick =
            event.altKey && (key === "ArrowUp" || key === "ArrowDown");
          if ((!lifting && !quick) || reorderRef.current) return;
          event.preventDefault();
          event.stopPropagation();
          const lift = prepareLift(rowId);
          if (typeof lift === "string") return announce(lift);
          if (!lift) return;
          if (quick) {
            const target = clampLine(
              lift.line + (key === "ArrowUp" ? -1 : 1),
              lift.first,
              lift.last,
            );
            return commitMove(lift, target, "keyboard");
          }
          const session = new ReorderSession({
            ...lift,
            from: lift.line,
            mode: "keyboard",
          });
          reorderRef.current = {
            kind: "keyboard",
            rowId,
            key: latest.current.reorderKey,
            lift,
            session,
          };
          announce(
            reorderMessages.lifted({ label: lift.label, position: positionOf(lift, lift.line) }),
          );
          return;
        }
        const { lift, session } = active;
        switch (key) {
          case "ArrowUp":
          case "ArrowDown":
          case "Home":
          case "End": {
            event.preventDefault();
            event.stopPropagation();
            const target =
              key === "Home"
                ? lift.first
                : key === "End"
                  ? lift.last
                  : session.target + (key === "ArrowUp" ? -1 : 1);
            if (!session.setTarget(target)) return;
            revealSlot(
              lift.container,
              lift.container,
              session.slot(),
              lift.measure(lift.line).size,
            );
            announce(
              reorderMessages.moved(
                lift.label,
                positionOf(lift, session.target),
              ),
            );
            return;
          }
          case " ":
          case "Enter":
            event.preventDefault();
            event.stopPropagation();
            reorderRef.current = null;
            commitMove(lift, session.target, "keyboard");
            session.finish(false);
            return;
          case "Escape":
            event.preventDefault();
            event.stopPropagation();
            reorderRef.current = null;
            session.finish(true);
            announce(
              reorderMessages.cancelled(
                lift.label,
                positionOf(lift, lift.line),
              ),
            );
            return;
          default:
        }
      },
      blur: (rowId) => {
        const active = reorderRef.current;
        if (active?.kind !== "keyboard" || active.rowId !== rowId) return;
        reorderRef.current = null;
        active.session.finish(true);
        announce(
          reorderMessages.cancelled(
            active.lift.label,
            positionOf(active.lift, active.lift.line),
          ),
        );
      },
    }),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- positionOf is pure; the rest are stable
    [gripTooltip, domId, prepareLift, commitMove, announce, m],
  );

  // Rows replaced, or the layout switched, mid-gesture: the line indexes no longer hold.
  useLayoutEffect(() => {
    const active = reorderRef.current;
    if (!active || active.key === reorderKey) return;
    reorderRef.current = null;
    if (active.kind === "pointer") active.drag.cancel();
    else active.session.finish(false);
  });
  useLayoutEffect(
    () => () => {
      const active = reorderRef.current;
      reorderRef.current = null;
      if (active?.kind === "pointer") active.drag.cancel();
      else active?.session.finish(false);
    },
    [mode],
  );

  /** Open or close a row. In a filtered result, that choice lasts as long as the result. */
  const toggleOpen = useCallback(
    (rowId: string) => {
      const current = latest.current;
      const row = current.expansionRows.get(rowId);
      if (!row) return;
      const open = current.isOpen(row);
      const ids = latestState.current.expanded ?? NO_IDS;
      if (current.revealMatches) {
        const closed = new Set(current.closedIds);
        if (open) closed.add(rowId);
        else closed.delete(rowId);
        setClosedInResult({ key: current.filterKey, ids: closed });
      }
      if (open) {
        current.childLoads.forget(row as never);
        if (ids.includes(rowId))
          setExpandedIds(ids.filter((id) => id !== rowId));
      } else if (
        !ids.includes(rowId) &&
        !(current.revealMatches && row.subRows.length > 0)
      )
        setExpandedIds([...ids, rowId]);
    },
    [setExpandedIds],
  );

  const rowController = useMemo<RowController>(
    () => ({
      toggleRow,
      toggleOpen,
      toggleExpanded: (rowId) =>
        setExpanded((current) => {
          const next = new Set(current);
          if (next.has(rowId)) next.delete(rowId);
          else next.add(rowId);
          return next;
        }),
      renderActions: (rowId, rowLabel, tabIndex) => {
        const current = latest.current;
        const row = current.rowsById.get(rowId);
        if (current.props.renderRowActions)
          return row === undefined ? null : current.props.renderRowActions(row);
        // As ActionMenu: no ⋯ when nothing applies to the row (R12.3).
        const set = row === undefined ? undefined : actionsOf(row);
        if (
          !set ||
          row === undefined ||
          !resolveActions(set, [row], "menu").length
        )
          return null;
        return (
          <Menu.Trigger
            handle={rowMenu}
            payload={rowId}
            render={
              <Button
                variant="ghost"
                size="sm"
                className="fa-dt-row-button fa-dt-actions"
                icon={<IconMoreHorizontal />}
                aria-label={m.actionsFor(rowLabel)}
                tabIndex={tabIndex}
                data-dt-interactive=""
              />
            }
          />
        );
      },
      wrap: (rowId, element) => {
        const current = latest.current;
        const row = current.rowsById.get(rowId);
        return current.props.rowWrapper && row !== undefined
          ? current.props.rowWrapper(row, element)
          : element;
      },
      toggleGroup: (groupId, all) =>
        setGroups((current) =>
          toggleCollapsed(
            current,
            groupId,
            latest.current.props.grouping?.groups ?? [],
            all,
          ),
        ),
      showMore: (groupId) => {
        const current = latest.current;
        const index =
          current.lines?.findIndex(
            (line) => line.kind === "more" && line.group.id === groupId,
          ) ?? -1;
        if (index >= 0) {
          focusAfterMore.current = { index, group: groupId };
          setActiveIndex(index);
        }
        setGroups((state) =>
          showMore(
            state,
            groupId,
            current.props.grouping?.pageSize ?? DEFAULT_GROUP_PAGE_SIZE,
          ),
        );
      },
      grip: reorderable ? gripController : undefined,
    }),
    [
      toggleRow,
      toggleOpen,
      rowMenu,
      actionsOf,
      setGroups,
      reorderable,
      gripController,
      m,
    ],
  );

  /* ── Expand-all: this view's loaded rows, and nothing that would fetch ────────── */
  const expandTargets = useMemo(
    () =>
      expandable
        ? expandableIds(
            flatRows as readonly TableRow[],
            (row) => hasPanel(row) || row.subRows.length > 0,
          )
        : NO_IDS,
    [expandable, flatRows, hasPanel],
  );
  const allOpen =
    expandTargets.length > 0 &&
    expandTargets.every((rowId) => {
      const row = expansionRows.get(rowId);
      return row ? isOpen(row) : true;
    });
  const expandTargetsRef = useRef(expandTargets);
  expandTargetsRef.current = expandTargets;
  const setAllOpen = useCallback(
    (open: boolean) => {
      const current = latest.current;
      const ids = latestState.current.expanded ?? NO_IDS;
      setClosedInResult({
        key: current.filterKey,
        ids:
          open || !current.revealMatches
            ? EMPTY_SET
            : new Set(expandTargetsRef.current),
      });
      setExpandedIds(
        open ? [...new Set([...ids, ...expandTargetsRef.current])] : NO_IDS,
      );
    },
    [setExpandedIds],
  );
  const expandAllLabel = allOpen
    ? m.collapseRows
    : infinite
      ? m.expandLoaded
      : m.expandPage;
  const offerExpandAll =
    expandable && props.expandAll !== false && expandTargets.length > 0;
  const expandAllControl = useMemo(
    () =>
      offerExpandAll ? (
        <ExpandAllButton
          open={allOpen}
          label={expandAllLabel}
          onToggle={() => setAllOpen(!allOpen)}
        />
      ) : undefined,
    [offerExpandAll, allOpen, expandAllLabel, setAllOpen],
  );
  const expanderColumn = expandable
    ? (visibleColumns.find((column) => column.id === tree?.column) ??
        visibleColumns[0])?.id
    : undefined;

  const commitWidth = useCallback(
    (columnId: string, width: number) => {
      updatePreferences((current) => ({
        ...current,
        widths: { ...current.widths, [columnId]: width },
      }));
    },
    [updatePreferences],
  );

  const changeColumnOrder = (id: string, target: number) => {
    const next = moveColumn(columnOrder, id, target, pinnedSet);
    props.onColumnOrderChange?.(next);
    if (props.columnOrder === undefined)
      updatePreferences((current) => ({ ...current, order: next }));
    const group = next.filter(
      (other) => pinnedSet.has(other) === pinnedSet.has(id),
    );
    setNotice(
      messages.columnMoved(
        { label: metaById.get(id)?.meta.label ?? id, position: group.indexOf(id) + 1, count: group.length },
      ),
    );
  };
  const columnOrderRef = useRef({ changeColumnOrder, columnOrder, pinnedSet });
  columnOrderRef.current = { changeColumnOrder, columnOrder, pinnedSet };

  const headerController = useMemo<HeaderController>(
    () => ({
      reorderColumn: (id, target) => {
        const current = columnOrderRef.current;
        const group = current.columnOrder.filter(
          (other) => current.pinnedSet.has(other) === current.pinnedSet.has(id),
        );
        if (group.includes(target))
          current.changeColumnOrder(id, group.indexOf(target));
      },
      moveColumn: (id, to) => {
        const current = columnOrderRef.current;
        const group = current.columnOrder.filter(
          (other) => current.pinnedSet.has(other) === current.pinnedSet.has(id),
        );
        const at = group.indexOf(id);
        const rtl =
          rootRef.current &&
          getComputedStyle(rootRef.current).direction === "rtl";
        current.changeColumnOrder(
          id,
          typeof to === "number"
            ? to
            : to === "start"
              ? 0
              : to === "end"
                ? group.length - 1
                : at + (to === "left" ? (rtl ? 1 : -1) : rtl ? -1 : 1),
        );
      },
      getColumn: (columnId) =>
        latest.current.table.getColumn(columnId) as never,
      toggleSort: (columnId, event) =>
        latest.current.table.getColumn(columnId)?.getToggleSortingHandler()?.(
          event,
        ),
      sortBy: (columnId, desc) =>
        setSorting(desc === null ? [] : [{ id: columnId, desc }]),
      togglePage: (value) =>
        setSelection(
          togglePage(
            latest.current.selection,
            latest.current.selectOrder,
            value,
          ),
        ),
      togglePin: (columnId) =>
        updatePreferences((current) => {
          const pins =
            current.pinned ??
            definitions
              .filter((entry) => entry.meta.pin)
              .map((entry) => entry.id);
          return {
            ...current,
            pinned: pins.includes(columnId)
              ? pins.filter((pin) => pin !== columnId)
              : [...pins, columnId],
          };
        }),
      hide: (columnId) =>
        commitHidden((current) => [...new Set([...current, columnId])]),
      setUserHidden: (columnId, hide) =>
        commitHidden((current) =>
          hide
            ? [...new Set([...current, columnId])]
            : current.filter((hiddenId) => hiddenId !== columnId),
        ),
      setColumnsHidden: (columnIds, hide) =>
        commitHidden((current) => {
          const target = new Set(columnIds);
          if (hide) return [...new Set([...current, ...columnIds])];
          return current.filter((hiddenId) => !target.has(hiddenId));
        }),
      autosize: (columnId) => {
        const root = rootRef.current;
        const entry = latest.current.metaById.get(columnId);
        if (!root || !entry) return;
        const width = measureContentWidth(root, {
          id: columnId,
          minWidth: entry.meta.minWidth,
          maxWidth: entry.meta.maxWidth,
        });
        if (width !== null) commitWidth(columnId, width);
      },
      resetWidth: (columnId) =>
        updatePreferences((current) => {
          const widths = { ...current.widths };
          delete widths[columnId];
          return { ...current, widths };
        }),
      resetColumns: () => {
        const current = latest.current.props;
        const defaultHidden = [...(current.defaultHiddenColumns ?? [])];
        current.onColumnOrderChange?.(
          normaliseColumnOrder(
            current.columns.map((column) => columnIdOf(column)),
            current.defaultColumnOrder,
          ),
        );
        current.onHiddenColumnsChange?.(defaultHidden);
        updatePreferences((prefs) => ({
          ...prefs,
          widths: {},
          order: null,
          hidden: defaultHidden,
          pinned: null,
        }));
      },
      openFilter: (columnId) => {
        const entry = latest.current.metaById.get(columnId);
        const cell = entry
          ? rootRef.current?.querySelector<HTMLElement>(
              `.fa-dt-th[data-col="${entry.key}"]`,
            )
          : null;
        latest.current.filterController.open(
          columnId,
          cell,
          cell?.querySelector<HTMLElement>(".fa-dt-th-menu") ?? null,
        );
      },
      setDensity: (next) => {
        latest.current.props.onDensityChange?.(next);
        if (latest.current.props.density === undefined)
          updatePreferences((current) => ({ ...current, density: next }));
      },
      toggleExpandAll: () => {
        setExpandAll((value) => !value);
        setExpanded(new Set());
      },
      startResize: (columnId, event: ReactPointerEvent<HTMLElement>) => {
        const root = rootRef.current;
        const entry = latest.current.metaById.get(columnId);
        if (!root || !entry) return;
        startPointerResize(
          event.nativeEvent,
          event.currentTarget,
          root,
          {
            id: columnId,
            minWidth: entry.meta.minWidth,
            maxWidth: entry.meta.maxWidth,
          },
          (width) => commitWidth(columnId, width),
        );
      },
      keyResize: (columnId, event: ReactKeyboardEvent<HTMLElement>) => {
        const root = rootRef.current;
        const entry = latest.current.metaById.get(columnId);
        if (!root || !entry) return;
        if (event.key === "Enter") {
          event.preventDefault();
          const width = measureContentWidth(root, {
            id: columnId,
            minWidth: entry.meta.minWidth,
            maxWidth: entry.meta.maxWidth,
          });
          if (width !== null) commitWidth(columnId, width);
          return;
        }
        const width = keyboardResize(event.nativeEvent, root, {
          id: columnId,
          minWidth: entry.meta.minWidth,
          maxWidth: entry.meta.maxWidth,
        });
        if (width !== null) commitWidth(columnId, width);
      },
    }),
    [setSorting, setSelection, updatePreferences, commitHidden, definitions, commitWidth],
  );

  /* ── Menus' content ───────────────────────────────────────────────────────────── */
  const resolveRowMenu = useCallback(
    (rowId: string): MenuContent<T> | null => {
      const current = latest.current;
      const row = current.rowsById.get(rowId);
      const set = row === undefined ? undefined : actionsOf(row);
      if (row === undefined || !set) return null;
      return {
        groups: resolveActions(set, [row], "menu"),
        targets: [row],
        label: current.getLabel(row),
      };
    },
    [actionsOf],
  );

  /** m.onlyValue / m.excludeValue for the right-clicked cell, when its column filters by value. */
  const resolveCellFilter = (
    rowId: string,
    target: EventTarget | null,
    rowElement: Element,
  ) => {
    if (!cellFilterable || !(target instanceof Element)) return null;
    const cell = target.closest<HTMLElement>("[data-col]");
    const columnId =
      cell && rowElement.contains(cell)
        ? idByKey.get(cell.dataset.col ?? "")
        : undefined;
    if (!columnId) return null;
    const row =
      (tree ? expansionRows.get(rowId) : undefined) ??
      pageRows.find((entry) => entry.id === rowId);
    const found = row
      ? cellFilter(filterController, columnId, row.getValue(columnId), m)
      : null;
    return found ? (
      <CellFilterItems target={found} controller={filterController} />
    ) : null;
  };

  /** The entity a right-clicked cell shows, when its column names one (a device's Site). */
  const resolveCellEntity = (
    rowId: string,
    target: EventTarget | null,
    rowElement: Element,
  ) => {
    if (!(target instanceof Element)) return null;
    const cell = target.closest<HTMLElement>("[data-col]");
    const columnId =
      cell && rowElement.contains(cell)
        ? idByKey.get(cell.dataset.col ?? "")
        : undefined;
    const entityOf = columnId ? metaById.get(columnId)?.meta.entity : undefined;
    const row = rowsById.get(rowId);
    if (!entityOf || row === undefined) return null;
    const entity = entityOf(row);
    if (!entity) return null;
    const groups = resolveActions(entity.actions, [entity.target], "context");
    return groups.length ? { entity, groups } : null;
  };

  /** The right-click menu for a row, or null when nothing applies (the native menu stays). */
  const resolveContextMenu = (
    rowId: string,
    target: EventTarget | null,
    rowElement: Element,
  ): MenuContent<T> | null => {
    const row = rowsById.get(rowId);
    if (row === undefined) return null;
    // A cell showing another entity offers that entity's actions, not the row's.
    const cellEntity = resolveCellEntity(rowId, target, rowElement);
    if (cellEntity)
      return {
        groups: [],
        targets: [row],
        custom: (
          <ActionMenuItems
            groups={cellEntity.groups}
            targets={[cellEntity.entity.target]}
            surface="context"
          />
        ),
        filter: resolveCellFilter(rowId, target, rowElement),
        label: cellEntity.entity.name,
      };
    // Right-click inside a multi-selection acts on the selection, like a file manager.
    const many = Boolean(selection[rowId]) && selectedTargets.length > 1;
    const targets = many ? selectedTargets : [row];
    const custom = renderRowContextMenu?.(row, targets);
    // One row resolves its own set (its header's); a selection shares what every row's set offers.
    const groups = hasActions
      ? resolveRowActions(targets, actionsOf, "context")
      : [];
    const filter = resolveCellFilter(rowId, target, rowElement);
    if ((custom === undefined || custom === null) && !groups.length && !filter)
      return null;
    return {
      groups,
      targets,
      custom,
      filter,
      label: many ? formatCount(targets.length, noun, locale) : getLabel(row),
    };
  };

  const bulkGroups = useMemo(
    () =>
      hasActions && selectedTargets.length
        ? resolveRowActions(selectedTargets, actionsOf, "bulk")
        : [],
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- actionsOf reads the latest props; the sets are the identity
    [hasActions, actions, getRowActions, selectedTargets, actionsOf],
  );

  /* ── Delegated pointer and keyboard handling on the rows ──────────────────────── */
  /** The body line under an event: a row, or (grouped) a group header or "Show more". */
  const lineFromEvent = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return null;
    const element = target.closest<HTMLElement>("[data-item][data-index]");
    // A table nested in a detail panel keeps its own lines.
    if (!element || element.closest(".fa-dt-scroll") !== scrollRef.current)
      return null;
    const kind = element.dataset.item as
      | "row"
      | "group"
      | "more"
      | "detail"
      | "child-status"
      | "child-more";
    return {
      element,
      kind,
      rowId: element.dataset.rowId ?? "",
      groupId: element.dataset.groupId ?? "",
      /** The row a panel, status or "Show more" line belongs to. */
      forRow: element.dataset.forRow ?? "",
      index: Number(element.dataset.index),
    };
  };
  const rowFromEvent = (target: EventTarget | null) => {
    const hit = lineFromEvent(target);
    return hit?.kind === "row" ? hit : null;
  };

  const openOnClick = props.rowOpen === "click" && Boolean(props.onRowOpen);
  const onRowsClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const hit = rowFromEvent(event.target);
    if (!hit || isInteractive(event.target, hit.element)) return;
    setActiveIndex(hit.index);
    if (
      openOnClick &&
      event.button === 0 &&
      event.detail <= 1 &&
      !(event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) &&
      !endsTextSelection(hit.element)
    ) {
      const row = rowsById.get(hit.rowId);
      if (row !== undefined) props.onRowOpen?.(row);
      return;
    }
    if (!selectable) return;
    if (event.shiftKey && anchor.current) {
      setSelection(
        selectRange(selection, selectOrder, anchor.current, hit.rowId, true),
      );
    } else if (event.metaKey || event.ctrlKey) {
      setSelection(toggleOne(selection, hit.rowId));
      anchor.current = hit.rowId;
    }
  };
  const onRowsDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    // With rowOpen "click" the first click of the pair has already opened the row.
    if (openOnClick) return;
    const hit = rowFromEvent(event.target);
    if (!hit || isInteractive(event.target, hit.element)) return;
    const row = rowsById.get(hit.rowId);
    if (row !== undefined) props.onRowOpen?.(row);
  };
  const onRowsMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    // Shift-click selects rows, not text.
    if (event.shiftKey && rowFromEvent(event.target)) event.preventDefault();
  };

  const lineIndexOfRow = (rowId: string) =>
    lines?.findIndex((line) => line.kind === "row" && line.row.id === rowId) ??
    -1;

  /** Keys on a group header or "Show more" line: toggle, collapse, expand, show more. */
  const onLineKeyDown = (
    event: ReactKeyboardEvent<HTMLDivElement>,
    hit: NonNullable<ReturnType<typeof lineFromEvent>>,
  ) => {
    if (
      hit.kind === "detail" ||
      hit.kind === "child-status" ||
      hit.kind === "child-more"
    ) {
      const backward =
        readingKey(event.key, event.currentTarget) === "ArrowLeft";
      if (backward) {
        event.preventDefault();
        focusRow(lineIndexOfRow(hit.forRow));
        return true;
      }
      if (event.key === "Enter" || event.key === " ") {
        // The line's own button: "Show more", or Retry after a failure.
        const button = hit.element.querySelector<HTMLElement>("button");
        if (!button) return false;
        event.preventDefault();
        button.click();
        return true;
      }
      return false;
    }
    const collapsed = groupState.collapsed.includes(hit.groupId);
    switch (event.key) {
      case "Enter":
      case " ":
        event.preventDefault();
        if (hit.kind === "more") rowController.showMore(hit.groupId);
        else rowController.toggleGroup(hit.groupId, event.altKey);
        return true;
      case "ArrowLeft":
      case "ArrowRight":
        if (hit.kind !== "group") return false;
        event.preventDefault();
        if (
          collapsed ===
          (event.key ===
            (getComputedStyle(rootRef.current!).direction === "rtl"
              ? "ArrowRight"
              : "ArrowLeft"))
        )
          return true;
        setGroups((current) =>
          setCollapsed(
            current,
            hit.groupId,
            event.key ===
              (getComputedStyle(rootRef.current!).direction === "rtl"
                ? "ArrowRight"
                : "ArrowLeft"),
          ),
        );
        return true;
      default:
        return false;
    }
  };

  const onGridKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const line = lineFromEvent(event.target);
    if (!line || event.target !== line.element) return;
    if (line.kind !== "row" && onLineKeyDown(event, line)) return;
    const hit = line;
    // A grid of cards: what the keys reach depends on what was drawn.
    const cardList =
      mode === "cards" && cardGrid
        ? hit.element.closest<HTMLElement>(".fa-dt-cards")
        : null;
    const drawn = cardList ? drawnLines(cardList) : null;
    const across = drawn ? linesAcross(drawn, hit.index) : 1;
    const lineHeight =
      across > 1 ? hit.element.offsetHeight : metrics.rowHeight;
    const page =
      across *
      Math.max(
        1,
        Math.floor((metrics.bodyHeight || lineHeight * 10) / lineHeight) -
          (across > 1 ? 0 : 1),
      );
    /** The row id at a line index (grouped bodies hold headers too). */
    const rowIdAt = (index: number) => {
      const clamped = Math.min(Math.max(index, 0), lineCount - 1);
      if (!lines) return order[clamped];
      const target = lines[clamped];
      return target?.kind === "row" ? target.row.id : undefined;
    };
    const move = (requested: number) => {
      event.preventDefault();
      // A selection extending with Shift steps over panels and status lines.
      let index = requested;
      if (expandable && lines && event.shiftKey && selectable) {
        const step = requested < hit.index ? -1 : 1;
        while (lines[index] && lines[index]?.kind !== "row") index += step;
        if (!lines[index]) index = hit.index;
      }
      focusRow(index);
      const target = rowIdAt(index);
      if (event.shiftKey && selectable && target && hit.kind === "row") {
        setSelection(
          selectRange(
            selection,
            selectOrder,
            anchor.current ?? hit.rowId,
            target,
            true,
          ),
        );
        anchor.current ??= hit.rowId;
      }
    };
    const mod = event.metaKey || event.ctrlKey;
    const expansionRow =
      hit.kind === "row" ? expansionRows.get(hit.rowId) : undefined;
    const openableRow =
      expansionRow && canOpen(expansionRow) ? expansionRow : undefined;
    switch (event.key) {
      case "ArrowDown":
        return move(drawn ? lineInNextRow(drawn, hit.index, 1) : hit.index + 1);
      case "ArrowUp":
        return move(drawn ? lineInNextRow(drawn, hit.index, -1) : hit.index - 1);
      case "Home":
        return move(0);
      case "End":
        return move(lineCount - 1);
      case "PageDown":
        return move(hit.index + page);
      case "PageUp":
        return move(hit.index - page);
      case " ":
        if (hit.kind !== "row") return;
        if (!selectable) {
          if (openableRow) {
            event.preventDefault();
            toggleOpen(hit.rowId);
          }
          return;
        }
        event.preventDefault();
        return toggleRow(hit.rowId, !selection[hit.rowId], event.shiftKey);
      case "Enter": {
        const row = hit.kind === "row" ? rowsById.get(hit.rowId) : undefined;
        if (row !== undefined && props.onRowOpen) {
          event.preventDefault();
          props.onRowOpen(row);
        } else if (openableRow) {
          event.preventDefault();
          toggleOpen(hit.rowId);
        }
        return;
      }
      case "ArrowRight":
      case "ArrowLeft": {
        if (hit.kind !== "row") return;
        const forward =
          readingKey(event.key, event.currentTarget) === "ArrowRight";
        // Across a grid these keys walk the cards; the expander is a Tab away.
        if (across > 1) return move(hit.index + (forward ? 1 : -1));
        if (openableRow) {
          const open = isOpen(openableRow);
          event.preventDefault();
          if (forward === !open) return toggleOpen(hit.rowId);
          if (forward) return focusRow(hit.index + 1);
        }
        // Treegrid: ← on a closed row moves to its parent.
        if (!forward && !openableRow?.subRows.length) {
          const parentId = expansionRows.get(hit.rowId)?.parentId;
          if (parentId !== undefined) {
            event.preventDefault();
            return focusRow(lineIndexOfRow(parentId));
          }
        }
        if (openableRow) return;
        const closed = !expandAll && !expanded.has(hit.rowId);
        if (
          (mode === "cards"
            ? !renderCard && cards.details.length
            : hiddenColumns.length) &&
          (forward ? closed : expanded.has(hit.rowId))
        ) {
          event.preventDefault();
          rowController.toggleExpanded(hit.rowId);
        }
        return;
      }
      case "Escape":
        if (selected) {
          event.preventDefault();
          setSelection({});
        }
        return;
      case "ContextMenu":
      case "F10":
        // The context menu's trigger takes the key when the rows have one (R11.5).
        if ((event.key === "F10" && !event.shiftKey) || event.defaultPrevented)
          return;
        event.preventDefault();
        hit.element.querySelector<HTMLElement>(".fa-dt-actions")?.click();
        return;
      default:
        if (mod && event.key.toLowerCase() === "a" && selectable) {
          event.preventDefault();
          setSelection(togglePage(selection, selectOrder, true));
        }
    }
  };

  /* ── Scroll: sync the header, show edges, keep the reader in place ────────────── */
  const edges = useScrollEdges(scrollRef);
  useHeaderWheel(headRef, scrollRef, mode === "table");
  useHeaderWheel(summaryRef, scrollRef, mode === "table" && summaryRows.length > 0);
  const onScroll = () => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (headRef.current) headRef.current.scrollLeft = scroller.scrollLeft;
    if (summaryRef.current) summaryRef.current.scrollLeft = scroller.scrollLeft;
  };
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (summaryRef.current) summaryRef.current.scrollLeft = scroller.scrollLeft;
  }, [summaryRows.length, visibleColumns]);
  const lastQuery = useRef(queryKey);
  useLayoutEffect(() => {
    if (lastQuery.current === queryKey) return;
    lastQuery.current = queryKey;
    // A new page or sort starts at the top.
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    setActiveIndex(0);
  }, [queryKey]);

  const applyPending = () => {
    liveRows.apply();
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  /* ── Which body to draw ───────────────────────────────────────────────────────── */
  // Grouped: collapsed groups are content too (their headers), even with no rows loaded.
  const hasLines = Boolean(lines?.length);
  const showSkeleton = loading && data.length === 0 && !hasLines;
  const showError = !showSkeleton && Boolean(error);
  const showEmpty =
    !showSkeleton && !showError && data.length === 0 && !hasLines;
  const fillRows = metrics.rowHeight
    ? Math.ceil(metrics.bodyHeight / metrics.rowHeight)
    : pagination.pageSize;
  const skeletonCount = Math.max(
    1,
    height === "fill" && measured
      ? Math.min(pagination.pageSize, fillRows || pagination.pageSize)
      : pagination.pageSize,
  );
  /** Plain rows that fill the body; a table as tall as its rows shows about a screen of them. */
  const plainFill =
    height === "fill" && metrics.bodyHeight
      ? Math.ceil(metrics.bodyHeight / (PLAIN_ROW_REM * metrics.rem))
      : 10;
  const firstRowIndex =
    (cursor || grouping ? 0 : pagination.pageIndex * pagination.pageSize) +
    headerRowCount +
    1;
  // An open row adds lines the server's count knows nothing about.
  const totalRows =
    grouping || expandable
      ? undefined
      : (rowCount ?? (cursor || loadMore.active ? undefined : data.length));
  const countLabelText = loadMore.active
    ? rowCount !== undefined
      ? m.loadedOf(
          formatNumber(data.length, 0, locale),
          formatCount(rowCount, noun, locale),
        )
      : m.loaded(formatCount(data.length, noun, locale))
    : formatCount(grouping ? groupTotal : (rowCount ?? data.length), noun, locale);
  // After a person's search or filter change has paused: say what is left, once the rows
  // have settled. When the pause ends a host may not have applied the search yet, or may be
  // loading or refetching, with the old rows still showing.
  useEffect(() => {
    if (!resultsDue.current || loading || refetching || error) return;
    if (normalizeSearch(searchQuery) !== requestedSearch.current) return;
    resultsDue.current = false;
    const query = searching ? searchQuery : "";
    announceCell(
      data.length === 0 && (query || filters.length)
        ? String(emptyText(noun, query, filters.length, "", m))
        : m.resultsFound(countLabelText),
    );
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- it runs when the pause ends or the rows settle, not on every render
  }, [resultsTick, loading, refetching, searchQuery, error, data.length, countLabelText]);
  const showTail = loadMore.active && !showSkeleton && !showError && !showEmpty;
  const colCount =
    visibleColumns.length + (selectable ? 2 : 1) + (reorderable ? 1 : 0);

  const rowsContainerProps = {
    onClick: onRowsClick,
    onDoubleClick: onRowsDoubleClick,
    onMouseDown: onRowsMouseDown,
    // Focus inside a panel keeps the panel mounted while its row scrolls away. A control in a
    // cell that takes focus (a click on a row's CopyButton) makes its row the tab stop, so Tab
    // and Shift+Tab continue from there.
    onFocus: (event: ReactFocusEvent<HTMLDivElement>) => {
      const hit = lineFromEvent(event.target);
      if (!hit) return;
      if (hit.kind === "detail" || (hit.kind === "row" && event.target !== hit.element))
        setActiveIndex(hit.index);
    },
    "data-row-open": openOnClick ? "click" : undefined,
  };

  const expansion: BodyExpansion<T> | undefined = !expandable
    ? undefined
    : {
        treegrid: Boolean(tree),
        expanderColumn,
        groupCount: grouping?.groups.length ?? 0,
        panelEstimate: (row) => {
          const height = props.rowDetailHeight;
          const rem =
            typeof height === "function" ? height(row) : height;
          return (rem ?? PANEL_ESTIMATE) * metrics.rem;
        },
        rowProps: (line) => {
          const row = line.row as unknown as TableRow;
          const open = isOpen(row) && canOpen(row);
          return {
            treegrid: Boolean(tree),
            level: line.level,
            position: line.position,
            setSize: line.setSize,
            openable: canOpen(row),
            open,
            expanderColumn,
            panelId: open && hasPanel(row) ? panelIdOf(domId, row.id) : undefined,
            context: tree?.isContext?.(row.original as T) ?? false,
          };
        },
        renderLine: (line, { index, top, measureRef }) => {
          const row = line.row as unknown as TableRow;
          const common = {
            label: getLabel(row.original as T),
            rowId: row.id,
            index,
            ariaRowIndex: firstRowIndex + index,
            top,
            active: index === active,
            colSpan: mode === "cards" ? 1 : colCount,
            level: line.level,
            treegrid: Boolean(tree),
          };
          const loads = childLoads as unknown as {
            request: (target: TableRow) => void;
            retry: (target: TableRow) => void;
          };
          if (line.kind === "detail")
            return (
              <DetailLine<T>
                {...common}
                panelId={panelIdOf(domId, row.id)}
                measureRef={measureRef}
                render={renderRowDetail as (row: T) => ReactNode}
                original={row.original as T}
              />
            );
          if (line.kind === "child-status")
            return (
              <ChildStatusLine
                {...common}
                lines={line.lines}
                status={childStatus(childLoads, row)}
                columns={visibleColumns}
                selectable={selectable}
                grip={reorderable}
                expanderColumn={expanderColumn}
                cards={mode === "cards" ? cards : undefined}
                actions={hasActions || Boolean(renderRowActions)}
                onRequest={() => loads.request(row)}
                onRetry={() => loads.retry(row)}
              />
            );
          return (
            <ChildMoreLine
              {...common}
              loaded={line.loaded}
              total={line.total}
              status={childStatus(childLoads, row)}
              onMore={() => {
                focusAfterChildren.current = { index, key: line.key };
                setActiveIndex(index);
                loads.retry(row);
              }}
            />
          );
        },
      };
  const hasContextMenu = Boolean(
    hasActions ||
      renderRowContextMenu ||
      cellFilterable ||
      definitions.some((entry) => entry.meta.entity),
  );
  const wrapRows = (element: ReactElement) =>
    hasContextMenu ? (
      <RowContextMenu<T>
        trigger={element}
        content={contextContent}
        onRun={onRun}
        onOpenChange={(open, details) => {
          if (!open) return;
          const eventTarget = details.event?.target ?? null;
          const hit = rowFromEvent(eventTarget);
          const content = hit
            ? resolveContextMenu(hit.rowId, eventTarget, hit.element)
            : null;
          if (!hit || !content) {
            details.cancel();
            return;
          }
          setContextContent(content);
          setActiveIndex(hit.index);
        }}
      />
    ) : (
      element
    );

  const cardGridProps = cardGrid
    ? {
        "data-grid": "",
        style: {
          "--_card-min": `${cardMinWidth}rem`,
          ...(cardMaxWidth !== undefined
            ? { "--_card-max": `${cardMaxWidth}rem` }
            : null),
        } as CSSProperties,
      }
    : undefined;

  // Swiping is a shortcut to the ⋯ menu, on cards that have the list's width to themselves.
  const swipes =
    mode === "cards" &&
    !cardGrid &&
    hasActions &&
    !renderRowActions &&
    hasSwipeActions(props.swipeActions);

  let body: ReactElement;
  if (showSkeleton) {
    body =
      mode === "cards" ? (
        <div
          {...cardGridProps}
          role="rowgroup"
          className="fa-dt-cards"
          data-variant={cardVariant}
          aria-hidden
        >
          <SkeletonCards
            count={
              cardGrid
                ? skeletonCount
                : plainCards
                  ? Math.min(pagination.pageSize, plainFill)
                  : Math.min(skeletonCount, 6)
            }
            layout={cards}
            selectable={selectable}
            actions={hasActions || Boolean(renderRowActions)}
            grip={reorderable}
            renderSkeleton={renderCard ? renderCardSkeleton : undefined}
          />
        </div>
      ) : (
        <div
          role="rowgroup"
          className="fa-dt-rows"
          aria-hidden
          style={{ height: `calc(var(--_row-h) * ${skeletonCount})` }}
        >
          <SkeletonRows
            count={skeletonCount}
            columns={visibleColumns}
            selectable={selectable}
            grip={reorderable}
          />
        </div>
      );
  } else if (showError || showEmpty) {
    body = (
      <div
        role="rowgroup"
        className="fa-dt-message-group"
        style={
          height === "auto"
            ? { minHeight: `calc(var(--_row-h) * ${skeletonCount})` }
            : undefined
        }
      >
        {showError ? (
          <BodyMessage
            tone="error"
            action={onRetry ? <RetryButton onRetry={onRetry} /> : undefined}
          >
            {error}
          </BodyMessage>
        ) : (
          <BodyMessage
            tone="empty"
            icon={searching || filters.length ? undefined : emptyIcon}
            action={
              searching || filters.length ? (
                <>
                  {searching ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        setSearch("");
                        focusSearch({ open: false });
                      }}
                    >
                      {m.clearSearch}
                    </Button>
                  ) : null}
                  {filters.length ? (
                    <Button size="sm" onClick={filterController.clearAll}>
                      {m.clearFilters}
                    </Button>
                  ) : null}
                </>
              ) : (
                emptyAction
              )
            }
          >
            {emptyText(
              noun,
              searching ? searchQuery : "",
              filters.length,
              emptyMessage ?? m.noRows,
              m,
            )}
          </BodyMessage>
        )}
      </div>
    );
  } else if (mode === "cards") {
    body = wrapRows(
      <div
        {...rowsContainerProps}
        {...cardGridProps}
        role="rowgroup"
        className={cx("fa-dt-cards", swipes && "fa-swipe")}
        data-variant={cardVariant}
      >
        <CardList<T>
          renderCard={renderCard}
          rows={pageRows}
          items={lines as readonly BodyLine<Row<DataTableFeatures, T>>[] | null}
          expansion={expansion}
          noun={noun}
          layout={cards}
          expanded={expanded}
          expandAll={expandAll}
          selection={selection}
          selectable={selectable}
          activeIndex={active}
          firstRowIndex={firstRowIndex}
          controller={rowController}
          getLabel={getLabel}
          gripOf={gripOf}
          revision={rowRevision}
          tail={
            showTail ? (
              <LoadMoreCard
                load={loadMore}
                scrollRef={scrollRef}
                layout={cards}
                selectable={selectable}
                actions={hasActions || Boolean(renderRowActions)}
                grip={reorderable}
                renderSkeleton={renderCard ? renderCardSkeleton : undefined}
              />
            ) : null
          }
        />
      </div>,
    );
  } else {
    body = (
      <VirtualRows<T>
        rows={pageRows}
        items={lines as readonly BodyLine<Row<DataTableFeatures, T>>[] | null}
        expansion={expansion}
        noun={noun}
        colSpan={colCount}
        scrollRef={scrollRef}
        virtualizerRef={virtualizerRef}
        columns={visibleColumns}
        hidden={hiddenColumns}
        selection={selection}
        selectable={selectable}
        activeIndex={active}
        expanded={expanded}
        expandAll={expandAll}
        rowHeight={metrics.rowHeight}
        detailHeight={detailRem * metrics.rem}
        firstRowIndex={firstRowIndex}
        renderAll={height === "auto"}
        controller={rowController}
        getLabel={getLabel}
        containerProps={rowsContainerProps}
        wrapContainer={wrapRows}
        gripOf={gripOf}
        revision={rowRevision}
        renderTail={
          showTail
            ? ({ index, top }) => (
                <LoadMoreRow
                  load={loadMore}
                  scrollRef={scrollRef}
                  top={top}
                  ariaRowIndex={firstRowIndex + index}
                  colSpan={colCount}
                  columns={visibleColumns}
                  selectable={selectable}
                  grip={reorderable}
                />
              )
            : undefined
        }
      />
    );
  }

  const settingsColumns = useMemo<SettingsColumnItem[]>(
    () =>
      orderColumns(
        drawnDefinitions,
        drawnDefinitions
          .filter((entry) => pinnedSet.has(entry.id))
          .map((entry) => entry.id),
      ).map((entry) => ({
        id: entry.id,
        label: entry.meta.label,
        hideable: entry.meta.hideable,
        ...(entry.meta.group ? { group: entry.meta.group } : {}),
      })),
    [drawnDefinitions, pinnedIds],
  );
  const sortableColumns = useMemo(
    () =>
      drawnDefinitions
        .filter((entry) => table.getColumn(entry.id)?.getCanSort())
        .map((entry) => ({ id: entry.id, label: entry.meta.label })),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- a column's sortability comes from its definition
    [drawnDefinitions],
  );
  const autoHiddenSet = useMemo(
    () =>
      new Set(
        mode === "cards"
          ? cards.details.map((column) => column.id)
          : layout.autoHidden,
      ),
    [mode, cards.details, layout.autoHidden],
  );
  const effectiveDensity = density ?? globalDensity();
  // Memoised so the header (memo) skips renders that change nothing it shows.
  const cardExpandAll = useMemo(
    () =>
      offerExpandAll && mode === "cards"
        ? { label: expandAllLabel, onToggle: () => setAllOpen(!allOpen) }
        : undefined,
    [offerExpandAll, mode, expandAllLabel, setAllOpen, allOpen],
  );
  const offerSort = mode === "cards" && cardSort && sortableColumns.length > 0;
  // Before measuring, a table is taken as narrow: the button then only ever appears, never overlaps.
  const sortFolded = offerSort && (compactTools || !measured || widthRem < CARD_SORT_FOLD_REM);
  const exportColumns: DataTableExportColumn<T>[] = [
    // A flat file has no indent: each row states its depth.
    ...(tree
      ? [
          {
            id: "level",
            header: m.exportLevel,
            value: (row: T) => rowLevels.current.get(getRowIdRef.current(row)),
          },
        ]
      : []),
    ...visibleColumns.map(
      (column): DataTableExportColumn<T> => ({
        id: column.id,
        header: column.meta.label,
        value: (row) =>
          column.meta.exportValue
            ? column.meta.exportValue(row)
            : table.getColumn(column.id)?.accessorFn?.(row, 0),
      }),
    ),
  ];
  const exportSettings = typeof props.export === "object" ? props.export : {};
  const exportRows = selected
    ? selectedTargets
    : flatRows.map((row) => row.original);
  const runExport = async (format: "csv" | "tsv") => {
    try {
      if (props.onExport) {
        await props.onExport({
          format,
          columns: exportColumns,
          filters,
          sort: sorting,
          selection,
          ...(expandable ? { expanded: expandedIds } : null),
        });
        return;
      }
      const options = {
        rows: exportRows,
        columns: exportColumns,
        headers: format === "csv" ? true : exportSettings.headers,
        bom: exportSettings.bom,
      };
      if (format === "tsv") {
        await writeClipboardText(exportTsv(options));
        announceCell(messages.copiedRows(exportRows.length));
        return;
      }
      const url = URL.createObjectURL(
        new Blob([exportCsv(options)], { type: "text/csv;charset=utf-8" }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = exportSettings.filename ?? `${id}.csv`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : messages.exportFailed);
    }
  };
  const [searchOpen, setSearchOpen] = useState(false);
  const exportRef = useRef(runExport);
  exportRef.current = runExport;
  const canExport = Boolean(props.export);
  const customCards = mode === "cards" && Boolean(renderCard);
  const settingsMenu = useMemo(() => {
    const activeCount = filterController.active.length + toggles.filter((toggle) => toggle.checked).length;
    return (
      <>
        {compactTools && toolbarSearch ? (
          <ToolbarSearch binding={toolbarSearch} narrow iconOnly expanded={searchOpen} onExpandedChange={setSearchOpen} />
        ) : null}
        <SettingsMenu
          compact={compactTools ? {
            filters: filterController,
            toggles,
            count: activeCount,
            countText: formatNumber(activeCount, 0, locale),
            details: mode === "table" && hiddenColumns.length ? { count: hiddenColumns.length, expanded: expandAll } : undefined,
            runExport: canExport ? (format) => void exportRef.current(format) : undefined,
          } : undefined}
          sort={
            sortFolded ? (
              <SortGroups
                columns={sortableColumns}
                sorting={sorting}
                controller={headerController}
              />
            ) : undefined
          }
          columns={customCards ? NO_COLUMNS : settingsColumns}
          columnGroups={props.columnGroups}
          userHidden={userHidden}
          autoHidden={autoHiddenSet}
          density={effectiveDensity}
          controller={headerController}
          expandAll={cardExpandAll}
          refresh={canRefresh ? () => void refreshRows() : undefined}
        />
      </>
    );
  }, [
    compactTools, toolbarSearch, searchOpen, filterController, toggles, locale,
    mode, hiddenColumns.length, expandAll, canExport, sortFolded, sortableColumns,
    sorting, headerController, customCards, settingsColumns, props.columnGroups,
    userHidden, autoHiddenSet, effectiveDensity, cardExpandAll, canRefresh, refreshRows,
  ]);
  const onCopy = (event: React.ClipboardEvent<HTMLDivElement>) => {
    if (
      (event.target as Element).closest(
        "input, textarea, [contenteditable='true'], [data-editing], [data-dt-panel]",
      )
    )
      return;
    if (selected) {
      event.preventDefault();
      event.clipboardData.setData(
        "text/plain",
        exportTsv({
          rows: exportRows,
          columns: exportColumns,
          headers: exportSettings.headers,
        }),
      );
      announceCell(messages.copiedRows(exportRows.length));
    } else {
      const cell = (event.target as Element).closest(
        ".fa-dt-cell, [data-cell-editable]",
      );
      if (cell) {
        event.preventDefault();
        event.clipboardData.setData("text/plain", cell.textContent ?? "");
      }
    }
  };

  const editableField = (rowId: string, columnId: string) => {
    const row = [
      ...(rootRef.current?.querySelectorAll<HTMLElement>("[data-row-id]") ??
        []),
    ].find((element) => element.dataset.rowId === rowId);
    const key = metaById.get(columnId)?.key;
    return row?.querySelector<HTMLElement>(
      `[data-col="${key}"] [data-cell-editable]`,
    );
  };
  const focusEditable = (target: { rowId: string; columnId: string }) => {
    const field = editableField(target.rowId, target.columnId);
    if (!field) return false;
    field.focus({ preventScroll: true });
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "F2", bubbles: true }),
    );
    return true;
  };
  editNavigation.current = (rowId, columnId, delta) => {
    const fieldsFor = (id: string) => {
      const row = rowsById.get(id);
      const more = expandAll || expanded.has(id);
      const fields =
        mode === "cards" && renderCard
          ? // Only the columns the host's card chose to draw.
            cardColumns.filter((field) => editableField(id, field.id))
          : mode === "cards"
            ? [
                cards.title,
                cards.subtitle,
                cards.status,
                ...cards.meta,
                ...(more ? cards.details : []),
              ].filter((field) => field !== undefined)
            : [...visibleColumns, ...(more ? hiddenColumns : [])];
      return fields.filter(
        (field) =>
          field.meta.edit &&
          field.meta.editable !== false &&
          (typeof field.meta.editable !== "function" ||
            field.meta.editable(row)) &&
          ((id === rowId && field.id === columnId) ||
            editStore.read(JSON.stringify([id, field.id]))?.status !==
              "pending"),
      );
    };
    let rowIndex = order.indexOf(rowId);
    if (rowIndex < 0) return false;
    let fieldIndex =
      fieldsFor(rowId).findIndex((field) => field.id === columnId) + delta;
    while (rowIndex >= 0 && rowIndex < order.length) {
      const targetId = order[rowIndex]!;
      const fields = fieldsFor(targetId);
      const field = fields[fieldIndex];
      if (field) {
        const target = { rowId: targetId, columnId: field.id };
        if (!focusEditable(target)) {
          pendingEditFocus.current = target;
          const line = lines
            ? lines.findIndex(
                (item) => item.kind === "row" && item.row.id === targetId,
              )
            : rowIndex;
          focusRow(line);
        }
        return true;
      }
      rowIndex += delta;
      if (rowIndex < 0 || rowIndex >= order.length) break;
      fieldIndex = delta > 0 ? 0 : fieldsFor(order[rowIndex]!).length - 1;
    }
    return false;
  };
  useLayoutEffect(() => {
    const request = pendingEditFocus.current;
    if (request && focusEditable(request)) pendingEditFocus.current = null;
  });

  // Measure rotated column headers to allocate exact vertical height and trailing/leading overhang.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (!hasRotatedHeaders) {
      root.style.removeProperty("--_head-h");
      root.style.removeProperty("--_head-overhang-start");
      root.style.removeProperty("--_head-overhang-end");
      return;
    }
    const measure = () => {
      const head = headRef.current;
      if (!head) return;
      const cells = [
        ...head.querySelectorAll<HTMLElement>(".fa-dt-th[data-col]"),
      ];
      if (!cells.length) return;
      const rem = remPx();
      const widths = cells.map((cell) => cell.offsetWidth);
      const totalDataW = widths.reduce((sum, w) => sum + w, 0);
      let leadW = 0;
      for (const lead of head.querySelectorAll<HTMLElement>(
        ".fa-dt-th.fa-dt-grip, .fa-dt-th.fa-dt-select",
      )) {
        leadW += lead.offsetWidth;
      }
      const items: RotatedHeaderMeasurement[] = [];
      let before = 0;
      cells.forEach((cell, index) => {
        const w = widths[index] ?? 0;
        const rot = cell.querySelector<HTMLElement>(".fa-dt-th-rot");
        const colKey = cell.dataset.col;
        const col = visibleColumns.find((entry) => entry.key === colKey);
        const angle = col ? headerAngles.get(col.id) : undefined;
        if (rot && angle !== undefined) {
          const labelEl = rot.querySelector<HTMLElement>(".fa-dt-th-label");
          // Expose the full column name on hover when a long rotated label truncates at maxHeight.
          if (labelEl) {
            const truncated = labelEl.scrollWidth > labelEl.clientWidth + 1;
            if (truncated && col) labelEl.title = col.meta.label;
            else labelEl.removeAttribute("title");
          }
          items.push({
            angleDeg: angle,
            labelWidthPx: rot.scrollWidth,
            lineHeightPx: rot.offsetHeight || rem * 1.125,
            columnWidthPx: w,
            offsetStartPx: leadW + before,
            offsetEndPx: Math.max(0, totalDataW - before - w),
          });
        }
        before += w;
      });
      if (!items.length) return;
      const baseHeightPx =
        head
          .querySelector<HTMLElement>(
            ".fa-dt-th:not([data-rotated]) > .fa-dt-th-button",
          )
          ?.offsetHeight || rem * 2.5;
      const geo = computeRotatedHeaderMetrics(items, {
        baseHeightPx,
        maxHeightPx: headerMaxHeightRem * rem,
        padTopPx: rem * 0.5,
        padBottomPx: rem * 0.5,
      });
      root.style.setProperty("--_head-h", `${geo.heightPx}px`);
      root.style.setProperty(
        "--_head-overhang-start",
        `${geo.overhangStartPx}px`,
      );
      root.style.setProperty("--_head-overhang-end", `${geo.overhangEndPx}px`);
    };
    measure();
    const head = headRef.current;
    const observer = head ? observeElementSizes(measure) : null;
    if (head && observer) {
      for (const rot of head.querySelectorAll<HTMLElement>(".fa-dt-th-rot")) {
        observer.observe(rot);
      }
      const flat = head.querySelector<HTMLElement>(
        ".fa-dt-th:not([data-rotated]) > .fa-dt-th-button",
      );
      if (flat) observer.observe(flat);
    }
    let live = true;
    void document.fonts?.ready.then(() => {
      if (live) measure();
    });
    return () => {
      live = false;
      observer?.disconnect();
    };
  }, [
    hasRotatedHeaders,
    headerAnglesKey,
    headerAngles,
    visibleColumns,
    headerMaxHeightRem,
    metrics.rem,
    widthRem,
    effectiveDensity,
    sorting,
    filtered,
  ]);

  const plainTools = coarse && phoneWide;
  const toolbarEnd =
    toolbar || props.export || mode === "cards" ? (
      <div
        className="fa-dt-toolbar-end"
        data-settings-last={toolbar || props.export ? undefined : ""}
      >
        {/* What shows only with cards comes first, so what stays put does not move when the view changes. */}
        {offerSort && !sortFolded ? (
          <CardSortMenu
            columns={sortableColumns}
            sorting={sorting}
            controller={headerController}
          />
        ) : null}
        {mode === "cards" ? settingsMenu : null}
        {props.export ? (
          <ExportMenu
            run={(format) => {
              void runExport(format);
            }}
          />
        ) : null}
        {toolbar}
      </div>
    ) : null;

  return (
    // Cells, the footer and filter summaries inside read the table's locale.
    <LocaleProvider locale={locale}>
      <MessagesProvider messages={providedMessages}>
        <EditingContext value={editContext}>
          <TableDragDrop>
            {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- delegated: "/" anywhere inside the table focuses its search (R16.8) */}
            <div
              ref={rootRef}
              id={domId}
              className={cx("fa-dt", className)}
              onCopy={onCopy}
              onKeyDown={searchKeys ? onRootKeyDown : undefined}
              data-height={height}
              data-mode={mode}
              data-density={density}
              data-selectable={selectable ? "" : undefined}
              data-reorderable={reorderable ? "" : undefined}
              data-trail={layout.trailButtons}
              data-pinned={
                visibleColumns.some((column) => column.pinned) ? "" : undefined
              }
              data-scrolled-top={edges.top ? "" : undefined}
              data-scrolled-bottom={edges.bottom ? "" : undefined}
              data-scrolled-left={edges.left ? "" : undefined}
              data-scrolled-right={edges.right ? "" : undefined}
              data-compact-tools={compactTools ? "" : undefined}
              data-plain-tools={plainTools ? "" : undefined}
              data-refetching={refetching ? "" : undefined}
              data-measured={measured ? "" : undefined}
              data-tier={statusOnly ? "status" : undefined}
              data-rotated-headers={hasRotatedHeaders ? "" : undefined}
              data-column-groups={hasColumnGroups ? "" : undefined}
              data-summary={summaryRows.length > 0 ? "" : undefined}
              style={rootVars}
            >
              <span ref={probeRef} className="fa-dt-probe" aria-hidden />
              {compactTools ? (
                <>
                  {toolbar ? <div className="fa-dt-toolbar">{toolbar}</div> : null}
                  {mode === "cards" ? (
                    <div className="fa-dt-card-tools">
                      <span className="fa-truncate">{countLabelText}</span>
                      {settingsMenu}
                    </div>
                  ) : null}
                  {filterLine ? (
                    <ActiveFilterLine
                      controller={filterController}
                      toggles={toggles}
                      search={toolbarSearch}
                      onRemove={removeChip}
                    />
                  ) : null}
                </>
              ) : toolbarEnd || hasFilterBar || toolbarSearch ? (
                <div className="fa-dt-toolbar">
                  {hasFilterBar || toolbarSearch ? (
                    <FilterBar
                      controller={filterController}
                      toggles={toggles}
                      search={toolbarSearch}
                      compact={
                        measured &&
                        widthRem < (coarse ? PHONE_REM : FILTERS_COMPACT_REM)
                      }
                      plain={plainTools}
                      line={filterLine}
                      end={toolbarEnd}
                      onRemove={removeChip}
                    />
                  ) : (
                    toolbarEnd
                  )}
                </div>
              ) : null}
              <div className="fa-dt-frame">
                <div
                  role={tree ? "treegrid" : "grid"}
                  className="fa-dt-grid"
                  aria-label={label}
                  aria-rowcount={
                    showSkeleton || showError || showEmpty
                      ? -1
                      : totalRows === undefined
                        ? -1
                        : totalRows + headerRowCount + summaryRows.length
                  }
                  aria-colcount={colCount}
                  aria-multiselectable={selectable || undefined}
                  aria-busy={
                    loading ||
                    refetching ||
                    pullRefresh.status === "refreshing" ||
                    Boolean(infinite?.loadingMore) ||
                    undefined
                  }
                  tabIndex={-1}
                  onKeyDown={onGridKeyDown}
                >
                  {mode === "table" ? (
                    <div
                      role="rowgroup"
                      ref={headRef}
                      className="glass-inset fa-dt-head"
                    >
                      <DataTableHeader
                        columns={visibleColumns}
                        sorting={sorting}
                        sized={sized}
                        selectable={selectable}
                        pageSelection={pageSelection(selection, selectOrder)}
                        pageRowCount={selectOrder.length}
                        loadedRows={Boolean(infinite)}
                        hiddenCount={compactTools ? 0 : hiddenColumns.length}
                        expandedAll={expandAll}
                        columnMenu={columnMenu}
                        controller={headerController}
                        filtered={filtered}
                        settings={settingsMenu}
                        reorderable={reorderable}
                        expanderColumn={expanderColumn}
                        expandControl={expandAllControl}
                        headerAngles={hasRotatedHeaders ? headerAngles : undefined}
                        headerMaxHeightRem={headerMaxHeightRem}
                        columnGroups={props.columnGroups}
                        hasColumnGroups={hasColumnGroups}
                      />
                    </div>
                  ) : null}
                  {/* The body box: a fill table's scroller is absolutely positioned inside it, which
              makes the scroller a relayout boundary (rows mount without laying out the page). */}
                  <div className="fa-dt-body">
                    <div
                      ref={scrollRef}
                      className="fa-dt-scroll"
                      data-scroll-container=""
                      onScroll={onScroll}
                    >
                      {body}
                    </div>
                  </div>
                  {mode === "table" && summaryRows.length > 0 ? (
                    <DataTableSummary
                      summaryRef={summaryRef}
                      columns={visibleColumns}
                      rows={summaryRows}
                      reorderable={reorderable}
                      selectable={selectable}
                      startRowIndex={firstRowIndex + pageRows.length}
                    />
                  ) : null}
                </div>
                <div className="fa-dt-progress" aria-hidden />
                {canRefresh ? <PullRefreshIndicator pull={pullRefresh} /> : null}
                {liveRows.pending > 0 ? (
                  <div className="fa-dt-new">
                    <Button
                      size="sm"
                      variant="primary"
                      shape="circle"
                      icon={<IconArrowUp />}
                      onClick={applyPending}
                    >
                      {m.newRows(liveRows.pending)}
                    </Button>
                  </div>
                ) : null}
              </div>
              <DataTableFooter<T>
                pageIndex={pagination.pageIndex}
                pageSize={pagination.pageSize}
                pageRows={data.length}
                rowCount={rowCount}
                pageSizes={pageSizes}
                cursor={cursor}
                onPageChange={(pageIndex) =>
                  setPagination((current) => ({ ...current, pageIndex }))
                }
                onPageSizeChange={(pageSize) =>
                  setPagination({ pageIndex: 0, pageSize })
                }
                compact={compactFooter}
                disabled={showSkeleton}
                loading={showSkeleton}
                updatedAt={updatedAt}
                status={status}
                label={label}
                countLabel={countLabelText}
                counted={Boolean(grouping) || Boolean(infinite)}
                countShown={compactTools && mode === "cards" && !statusOnly}
                bulk={{
                  count: selected,
                  targets: selectedTargets,
                  groups: bulkGroups,
                  onRun,
                  label: formatCount(selectedTargets.length, noun, locale),
                  custom: renderBulkActions?.(selectedTargets, () =>
                    setSelection({}),
                  ),
                  clear: () => setSelection({}),
                  narrow: measured && widthRem < 40,
                }}
              />
              {hasActions && !renderRowActions ? (
                <RowActionsMenu<T>
                  handle={rowMenu}
                  resolve={resolveRowMenu}
                  onRun={onRun}
                />
              ) : null}
              {swipes && props.swipeActions ? (
                <Suspense fallback={null}>
                  <CardSwipe<T>
                    scrollRef={scrollRef}
                    swipe={props.swipeActions}
                    resolve={resolveRowMenu}
                    onRun={onRun}
                  />
                </Suspense>
              ) : null}
              {mode === "table" ? (
                <ColumnMenu
                  handle={columnMenu}
                  controller={headerController}
                  sorting={sorting}
                  sized={sized}
                  pinned={pinnedSet}
                  filters={filterController}
                />
              ) : null}
              {hasFilterBar ? (
                <FilterPopover controller={filterController} />
              ) : null}
              {tree?.onLoadChildren ? <ChildAnnouncer /> : null}
              {reorderable ? (
                <>
                  <span id={`${domId}-reorder-help`} hidden>
                    {reorderMessages.instructions}
                  </span>
                  <div
                    ref={announcerRef}
                    className="fa-dt-announcer"
                    aria-live="polite"
                    aria-atomic="true"
                  />
                  <TooltipPrimitive.Root
                    handle={gripTooltip}
                    disableHoverablePopup
                  >
                    {({ payload }) => (
                      <TooltipPopup side="top" align="center" arrow>
                        {payload ?? null}
                      </TooltipPopup>
                    )}
                  </TooltipPrimitive.Root>
                </>
              ) : null}
            </div>
            <div
              className="fa-dt-announcer"
              aria-live="polite"
              aria-atomic="true"
            >
              {notice}
            </div>
          </TableDragDrop>
        </EditingContext>
      </MessagesProvider>
    </LocaleProvider>
  );
}
