import { useDataTableMessages } from "./use-messages.js";
import { useMessages } from "../../lib/i18n/index.js";
import { pullRefreshMessages } from "../pull-refresh/messages.js";
import {
  DropZoneScope,
  useDraggable,
  useDropZone,
  type DragDropAnnouncements,
} from "../drag-drop/index.js";
import type { Column, RowData, SortingState } from "@tanstack/react-table";
import {
  createContext,
  memo,
  useContext,
  useId,
  useMemo,
  useCallback,
  useRef,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  IconChevronDown,
  IconClose,
  IconColumns,
  IconRefresh,
  IconSliders,
  IconEyeOff,
  IconFilter,
  IconFitWidth,
  IconGrip,
  IconPin,
  IconSort,
  IconSortAsc,
  IconSortDesc,
  IconUndo,
} from "../../icons/generated/icons.js";
import { Button } from "../button/index.js";
import { Menu, type MenuPrimitive } from "../menu/index.js";
import { Tooltip } from "../tooltip/index.js";
import { FilterMenuItems } from "./filters/bar.js";
import type { DataTableFilterToggle } from "./types.js";
import { SelectCheckbox } from "./checkbox.js";
import {
  buildColumnGroupSpans,
  partitionSettingsColumns,
  type DataTableColumnGroup,
  type DataTableHeaderContext,
  type SettingsColumnItem,
} from "./column-groups.js";
import type { DataTableFeatures } from "./features.js";
import type { FilterController } from "./filters/controller.js";
import {
  DEFAULT_HEADER_ROTATE_MAX_HEIGHT,
  maxRotatedLabelRem,
  rotatedBaselineShiftPercent,
  rotatedSkewDeg,
  rotatedSkewTan,
} from "./header-rotate.js";
import type { PageSelection } from "./selection.js";
import type { ColumnInfo } from "./row.js";
import type { DataTableDensity } from "./types.js";

export interface HeaderController {
  moveColumn: (
    columnId: string,
    to: number | "left" | "right" | "start" | "end",
  ) => void;
  reorderColumn: (columnId: string, targetId: string) => void;
  toggleSort: (columnId: string, event: unknown) => void;
  sortBy: (columnId: string, desc: boolean | null) => void;
  togglePage: (value: boolean) => void;
  togglePin: (columnId: string) => void;
  hide: (columnId: string) => void;
  setUserHidden: (columnId: string, hidden: boolean) => void;
  setColumnsHidden: (columnIds: readonly string[], hidden: boolean) => void;
  autosize: (columnId: string) => void;
  resetWidth: (columnId: string) => void;
  resetColumns: () => void;
  /** Open the column's filter editor anchored to its header cell (R16.7). */
  openFilter: (columnId: string) => void;
  setDensity: (density: DataTableDensity) => void;
  toggleExpandAll: () => void;
  startResize: (
    columnId: string,
    event: ReactPointerEvent<HTMLElement>,
  ) => void;
  keyResize: (columnId: string, event: ReactKeyboardEvent<HTMLElement>) => void;
  getColumn: (
    columnId: string,
  ) => Column<DataTableFeatures, RowData> | undefined;
}

export interface HeaderProps {
  /** Typed column definitions, including rendering, sorting, priorities and filters. */
  columns: readonly ColumnInfo[];
  sorting: SortingState;
  /** User-sized columns (have a width to reset). */
  sized: ReadonlySet<string>;
  selectable: boolean;
  pageSelection: PageSelection;
  pageRowCount: number;
  /** Infinite loading: the select-all box covers the loaded rows, not a page. */
  loadedRows?: boolean;
  hiddenCount: number;
  expandedAll: boolean;
  columnMenu: MenuPrimitive.Handle<string>;
  controller: HeaderController;
  /** Filtered column ids: their headers show the filter glyph. */
  filtered: ReadonlySet<string>;
  settings: ReactNode;
  /** Draw the reorder grip column's header. */
  reorderable?: boolean;
  /** The column that holds the row expanders. */
  expanderColumn?: string;
  /** Over them: expand-all, or a space that keeps the header in line with the rows. */
  expandControl?: ReactNode;
  /** Resolved header rotation angle (degrees, non-zero) by column id. */
  headerAngles?: ReadonlyMap<string, number>;
  /** Maximum height (in rem) allocated to rotated headers. */
  headerMaxHeightRem?: number;
  /** Column group definitions for the sticky category header band (#61). */
  columnGroups?: readonly DataTableColumnGroup[];
  /** Whether to draw the column group band above the column headers. */
  hasColumnGroups?: boolean;
}

function SortGlyph({ direction }: { direction: false | "asc" | "desc" }) {
  if (direction === "asc")
    return <IconSortAsc className="fa-dt-sort-glyph" data-active="" />;
  if (direction === "desc")
    return <IconSortDesc className="fa-dt-sort-glyph" data-active="" />;
  return <IconSort className="fa-dt-sort-glyph" />;
}

/** The header's column drags: the table's namespace, words and instructions. */
const ColumnDrag = /* @__PURE__ */ createContext<{ scope: string; describedBy: string; announcements: Partial<DragDropAnnouncements> } | null>(null);

function HeaderCell({
  column,
  colIndex,
  sortIndex,
  direction,
  multi,
  filtered,
  columnMenu,
  controller,
  expander,
  rotateAngle,
  headerMaxHeightRem,
}: {
  /** The expander column: what stands over the rows' expanders (a space, or expand-all). */
  expander?: ReactNode;
  column: ColumnInfo;
  /** 1-based ARIA column index. */
  colIndex: number;
  sortIndex: number;
  direction: false | "asc" | "desc";
  multi: boolean;
  filtered: boolean;
  columnMenu: MenuPrimitive.Handle<string>;
  controller: HeaderController;
  /** Non-zero rotation angle in degrees, or undefined when horizontal. */
  rotateAngle?: number;
  headerMaxHeightRem: number;
}) {
  const m = useDataTableMessages();
  const labelId = useId();
  const words = useContext(ColumnDrag);
  // The table's own ids and types: in a host's provider, other tables and the host's items never meet them.
  const drag = useDraggable({
    id: `${words?.scope ?? ""}:${column.id}`,
    type: `${column.pinned ? "pinned-column" : "column"}:${words?.scope ?? ""}`,
    data: column.id,
    label: m.reorderColumn(column.meta.label),
    announcements: words?.announcements,
    describedBy: words?.describedBy,
  });
  const { meta } = column;
  const canReorder = meta.reorderable !== false;
  const canResize = meta.resizable !== false;
  const sortable = controller.getColumn(column.id)?.getCanSort() ?? false;
  const clickableAction = !sortable && Boolean(meta.onHeaderClick);
  const hasHeaderButton = sortable || clickableAction;
  const ariaSort =
    sortIndex === 0 && direction
      ? direction === "asc"
        ? "ascending"
        : "descending"
      : undefined;
  const rotated = rotateAngle !== undefined && rotateAngle !== 0;
  const headerCtx: DataTableHeaderContext = {
    id: column.id,
    header: meta.label,
    group: meta.group,
    rotated,
    angle: rotateAngle ?? 0,
    sorted: direction,
    filtered,
  };
  const labelContent = (
    <>
      <span
        id={labelId}
        className="fa-dt-th-label"
        aria-hidden={filtered || undefined}
      >
        {meta.headerIcon ? (
          <span className="fa-dt-th-icon" aria-hidden="true">
            {meta.headerIcon}
          </span>
        ) : null}
        {meta.renderHeader ? meta.renderHeader(headerCtx) : <span className="fa-dt-th-text">{meta.label}</span>}
      </span>
      {filtered ? (
        <>
          <IconFilter className="fa-dt-filter-glyph" />
          <span className="sr-only">{m.filtered(meta.label)}</span>
        </>
      ) : null}
      {sortable ? <SortGlyph direction={direction} /> : null}
      {multi && direction ? (
        <span className="fa-dt-sort-index" aria-hidden>
          {sortIndex + 1}
        </span>
      ) : null}
    </>
  );
  const label = rotated ? (
    <span className="fa-dt-th-rot">{labelContent}</span>
  ) : (
    labelContent
  );
  const tooltipText = meta.headerDescription
    ? `${meta.label} — ${meta.headerDescription}`
    : rotated
      ? meta.label
      : undefined;
  const headerTrigger = sortable ? (
    <button
      type="button"
      className="fa-dt-th-button fa-pressable"
      aria-label={meta.renderHeader ? meta.label : undefined}
      onClick={(event) => controller.toggleSort(column.id, event)}
      aria-keyshortcuts="Alt+ArrowDown"
      title={tooltipText ? undefined : multi || direction ? undefined : m.multiSortHint}
    >
      {label}
    </button>
  ) : clickableAction ? (
    <button
      type="button"
      className="fa-dt-th-button fa-pressable"
      data-header-action=""
      aria-label={meta.renderHeader ? meta.label : undefined}
      onClick={() => meta.onHeaderClick?.(headerCtx)}
      aria-keyshortcuts="Alt+ArrowDown"
    >
      {label}
    </button>
  ) : (
    <span
      className="fa-dt-th-button"
      data-custom-header={meta.renderHeader ? "" : undefined}
    >
      {label}
    </span>
  );
  const cellStyle = rotated
    ? ({
        ...column.style,
        "--_th-angle": `${rotateAngle}deg`,
        "--_th-shift": `${rotatedBaselineShiftPercent(rotateAngle)}%`,
        "--_th-max-len": `${maxRotatedLabelRem(rotateAngle, headerMaxHeightRem)}rem`,
        "--_th-skew": `${rotatedSkewDeg(rotateAngle)}deg`,
        "--_th-skew-tan": rotatedSkewTan(rotateAngle),
      } as CSSProperties)
    : column.style;
  // On sortable/clickable columns the menu button stays out of the tab order: Alt+↓, Shift+F10 or the
  // context-menu key on the header button (or a right-click) opens it, so a column costs two
  // tab stops (action, resize), not three.
  const openMenu = (cell: HTMLElement) =>
    cell.querySelector<HTMLElement>(".fa-dt-th-menu")?.click();
  const gripNode = canReorder ? (
    <span
      ref={drag.handleRef}
      {...drag.handleProps}
      className="fa-dt-column-grip"
      aria-roledescription={m.draggable}
      aria-label={m.reorderColumn(meta.label)}
    >
      <IconGrip />
    </span>
  ) : null;
  const menuNode = (
    <Menu.Trigger
      handle={columnMenu}
      payload={column.id}
      render={
        <Button
          variant="ghost"
          size={rotated ? "xs" : "sm"}
          className="fa-dt-th-menu"
          icon={<IconChevronDown />}
          aria-label={m.columnOptions(meta.label)}
          tabIndex={hasHeaderButton ? -1 : undefined}
        />
      }
    />
  );
  return (
    <div
      ref={canReorder ? drag.ref : undefined}
      role="columnheader"
      aria-colindex={colIndex}
      // Named by the canonical plain-text label when custom content is rendered, else by the label span.
      aria-label={meta.renderHeader ? meta.label : undefined}
      aria-labelledby={meta.renderHeader ? undefined : labelId}
      className="fa-dt-th"
      tabIndex={-1}
      onContextMenu={(event) => {
        event.preventDefault();
        openMenu(event.currentTarget);
      }}
      onKeyDown={(event) => {
        if (
          event.target !== event.currentTarget.querySelector(".fa-dt-th-button")
        )
          return;
        if (
          (event.altKey && event.key === "ArrowDown") ||
          event.key === "ContextMenu" ||
          (event.shiftKey && event.key === "F10")
        ) {
          event.preventDefault();
          openMenu(event.currentTarget);
        }
      }}
      aria-sort={ariaSort}
      data-col={column.key}
      data-align={meta.align}
      data-pinned={column.pinned ? "" : undefined}
      data-edge={column.edge ? "" : undefined}
      data-group-start={column.groupStart ? "" : undefined}
      data-sorted={direction || undefined}
      data-filtered={filtered ? "" : undefined}
      data-expander={expander === undefined ? undefined : ""}
      data-rotated={rotated ? (rotateAngle < 0 ? "start" : "end") : undefined}
      style={cellStyle}
    >
      {expander}
      {rotated ? null : gripNode}
      {tooltipText ? (
        <Tooltip content={tooltipText} side="top">
          {headerTrigger}
        </Tooltip>
      ) : (
        headerTrigger
      )}
      {rotated ? (
        <div className="fa-dt-th-tools">
          {gripNode}
          {menuNode}
        </div>
      ) : (
        menuNode
      )}
      {canResize ? (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={m.resizeColumn(meta.label)}
          aria-valuemin={Math.round(meta.minWidth * 16)}
          aria-valuemax={Math.round(meta.maxWidth * 16)}
          aria-valuenow={Math.round(meta.width * 16)}
          tabIndex={0}
          className="fa-dt-resize"
          onPointerDown={(event) => controller.startResize(column.id, event)}
          onKeyDown={(event) => controller.keyResize(column.id, event)}
          onDoubleClick={() => controller.autosize(column.id)}
        />
      ) : null}
    </div>
  );
}

function HeaderView({
  columns,
  sorting,
  selectable,
  pageSelection,
  pageRowCount,
  loadedRows = false,
  hiddenCount,
  expandedAll,
  columnMenu,
  controller,
  filtered,
  settings,
  reorderable = false,
  expanderColumn,
  expandControl = <span className="fa-dt-expander" data-spacer="" />,
  headerAngles,
  headerMaxHeightRem = DEFAULT_HEADER_ROTATE_MAX_HEIGHT,
  columnGroups,
  hasColumnGroups = false,
}: HeaderProps) {
  const m = useDataTableMessages();
  const zoneId = useId();
  const instructionsId = `${zoneId}-instructions`;
  const columnWords = useMemo(
    () => ({
      scope: zoneId,
      describedBy: instructionsId,
      announcements: {
                lifted: (item, place, input) =>
                  m.reorderLifted(
                    { label: item.label, position: m.reorderPosition({ position: place.position ?? 1, count: place.count ?? 1 }), pointer: input === "pointer" },
                  ),
                moved: (item, place, reason) =>
                  reason ??
                  m.reorderMoved(
                    item.label,
                    m.reorderPosition({ position: place.position ?? 1, count: place.count ?? 1 }),
                  ),
                dropped: (item, place) =>
                  m.reorderDropped(
                    item.label,
                    m.reorderPosition({ position: place.position ?? 1, count: place.count ?? 1 }),
                  ),
                cancelled: (item, place) =>
                  m.reorderCancelled(
                    item.label,
                    m.reorderPosition({ position: place.position ?? 1, count: place.count ?? 1 }),
                  ),
                blocked: (item) => m.columnMoveBlocked(item.label),
                failed: (item, _place, reason) =>
                  reason ?? m.columnMoveBlocked(item.label),
              } satisfies Partial<DragDropAnnouncements>,
    }),
    [m, zoneId, instructionsId],
  );
  const headerRef = useRef<HTMLDivElement>(null);
  const clearMarker = () =>
    headerRef.current
      ?.querySelectorAll("[data-column-insertion]")
      .forEach((el) => el.removeAttribute("data-column-insertion"));
  const pinnedCount = columns.filter((column) => column.pinned).length;
  const zone = useDropZone({
    id: zoneId,
    label: m.columns,
    sort: "horizontal",
    accept: [`column:${zoneId}`, `pinned-column:${zoneId}`],
    validate: (drag, target) =>
      target.index !== null &&
      (drag.item.type === `pinned-column:${zoneId}`
        ? target.index < pinnedCount
        : target.index >= pinnedCount),
    onDragOver: (event) => {
      clearMarker();
      const targetIndex = event.target.index;
      if (targetIndex == null) return;
      const from = columns.findIndex((column) => column.id === event.item.data);
      const target = headerRef.current?.querySelectorAll<HTMLElement>(
        ".fa-dt-th[data-col]",
      )[targetIndex];
      target?.setAttribute(
        "data-column-insertion",
        from < targetIndex ? "after" : "before",
      );
    },
    onDragLeave: clearMarker,
    onDrop: (event) => {
      clearMarker();
      const target = columns[event.target.index ?? -1];
      if (target) controller.reorderColumn(event.item.data as string, target.id);
    },
  });
  const setHeaderRef = useCallback(
    (element: HTMLDivElement | null) => {
      headerRef.current = element;
      zone.ref(element);
    },
    [zone.ref],
  );
  const multi = sorting.length > 1;
  const leadingColOffset = (reorderable ? 1 : 0) + (selectable ? 1 : 0);
  const groupSpans = useMemo(
    () =>
      hasColumnGroups
        ? buildColumnGroupSpans(columns, columnGroups, leadingColOffset)
        : [],
    [hasColumnGroups, columns, columnGroups, leadingColOffset],
  );
  return (
    <ColumnDrag value={columnWords}>
    <DropZoneScope zoneId={zoneId}>
      <span id={instructionsId} hidden>
        {m.columnDragInstructions}
      </span>
      {hasColumnGroups ? (
        <div
          role="row"
          className="fa-dt-row fa-dt-group-head-row"
          aria-rowindex={1}
        >
          {reorderable ? (
            <div className="fa-dt-th fa-dt-grip" aria-hidden />
          ) : null}
          {selectable ? (
            <div className="fa-dt-th fa-dt-select" aria-hidden />
          ) : null}
          {groupSpans.map((span) => {
            if (!span.groupId) {
              return (
                <div
                  key={span.key}
                  className="fa-dt-th fa-dt-group-th fa-dt-group-th-empty"
                  aria-hidden
                  data-pinned={span.pinned ? "" : undefined}
                  data-edge={span.edge ? "" : undefined}
                  data-group-start={span.groupStart ? "" : undefined}
                  style={span.style}
                />
              );
            }
            const content = (
              <span className="fa-dt-group-th-label">
                {span.icon ? (
                  <span className="fa-dt-th-icon" aria-hidden="true">
                    {span.icon}
                  </span>
                ) : null}
                <span className="fa-dt-text">{span.label}</span>
              </span>
            );
            return (
              <div
                key={span.key}
                role="columnheader"
                aria-colspan={span.span}
                aria-colindex={span.colIndex}
                className="fa-dt-th fa-dt-group-th"
                data-group={span.groupId}
                data-pinned={span.pinned ? "" : undefined}
                data-edge={span.edge ? "" : undefined}
                data-group-start={span.groupStart ? "" : undefined}
                style={span.style}
              >
                {span.description ? (
                  <Tooltip
                    content={`${span.label} — ${span.description}`}
                    side="top"
                  >
                    {content}
                  </Tooltip>
                ) : (
                  content
                )}
              </div>
            );
          })}
          <div className="fa-dt-th fa-dt-trail" aria-hidden />
        </div>
      ) : null}
      <div
        ref={setHeaderRef}
        role="row"
        className="fa-dt-row fa-dt-head-row"
        aria-rowindex={hasColumnGroups ? 2 : 1}
      >
        {reorderable ? (
          <div
            role="columnheader"
            aria-colindex={1}
            className="fa-dt-th fa-dt-grip"
          >
            {/* Named in text, not aria-label: a header needs content (axe empty-table-header). */}
            <span className="fa-dt-sr">{m.rowOrder}</span>
          </div>
        ) : null}
        {selectable ? (
          <div
            role="columnheader"
            aria-colindex={reorderable ? 2 : 1}
            className="fa-dt-th fa-dt-select"
          >
            <SelectCheckbox
              checked={pageSelection === "all"}
              indeterminate={pageSelection === "some"}
              label={loadedRows ? m.selectLoaded : m.selectPage}
              onToggle={() => controller.togglePage(pageSelection !== "all")}
              tabIndex={pageRowCount ? 0 : -1}
            />
          </div>
        ) : null}
        {columns.map((column, index) => {
          const sortIndex = sorting.findIndex((sort) => sort.id === column.id);
          const sort = sortIndex >= 0 ? sorting[sortIndex] : undefined;
          return (
            <HeaderCell
              key={column.id}
              column={column}
              colIndex={leadingColOffset + index + 1}
              sortIndex={sortIndex}
              direction={sort ? (sort.desc ? "desc" : "asc") : false}
              multi={multi}
              filtered={filtered.has(column.id)}
              columnMenu={columnMenu}
              controller={controller}
              expander={column.id === expanderColumn ? expandControl : undefined}
              rotateAngle={headerAngles?.get(column.id)}
              headerMaxHeightRem={headerMaxHeightRem}
            />
          );
        })}
        <div
          role="columnheader"
          aria-colindex={leadingColOffset + columns.length + 1}
          className="fa-dt-th fa-dt-trail"
          aria-label={m.rowActions}
        >
          {hiddenCount ? (
            <Button
              variant={expandedAll ? "soft" : "ghost"}
              size="sm"
              className="fa-dt-more"
              aria-pressed={expandedAll}
              aria-label={m.moreColumns(hiddenCount)}
              onClick={controller.toggleExpandAll}
            >
              +{hiddenCount}
            </Button>
          ) : null}
          {settings}
        </div>
      </div>
    </DropZoneScope>
    </ColumnDrag>
  );
}

export const DataTableHeader = /* @__PURE__ */ memo(HeaderView);

/** One column menu for the whole header (sort, filter, pin, fit, reset, hide): the shared Menu. */
export function ColumnMenu({
  handle,
  controller,
  sorting,
  sized,
  pinned,
  filters,
}: {
  handle: MenuPrimitive.Handle<string>;
  controller: HeaderController;
  sorting: SortingState;
  sized: ReadonlySet<string>;
  pinned: ReadonlySet<string>;
  filters: FilterController;
}) {
  // Choosing m.filter hands focus to the editor, so the closing menu must not take it back.
  const m = useDataTableMessages();
  const openingFilter = useRef(false);
  return (
    <Menu.Root
      handle={handle}
      onOpenChange={(open) => {
        if (open) openingFilter.current = false;
      }}
    >
      {({ payload }) => {
        const column = payload ? controller.getColumn(payload) : undefined;
        if (!column || !payload)
          return <Menu.Popup align="start">{null}</Menu.Popup>;
        const meta = column.columnDef.meta;
        const sort = sorting.find((entry) => entry.id === payload);
        const canSort = column.getCanSort();
        const isPinned = pinned.has(payload);
        const canFilter = Boolean(filters.column(payload));
        const hint = filters.hintOf(payload);
        return (
          <Menu.Popup
            align="start"
            aria-label={m.columnMenu(meta?.label ?? payload)}
            finalFocus={() => !openingFilter.current}
          >
            {canSort ? (
              <Menu.Group>
                <Menu.Item
                  icon={<IconSortAsc />}
                  data-selected={sort && !sort.desc ? "" : undefined}
                  onClick={() => controller.sortBy(payload, false)}
                >
                  {m.sortAscending}
                </Menu.Item>
                <Menu.Item
                  icon={<IconSortDesc />}
                  data-selected={sort?.desc ? "" : undefined}
                  onClick={() => controller.sortBy(payload, true)}
                >
                  {m.sortDescending}
                </Menu.Item>
                {sort ? (
                  <Menu.Item
                    icon={<IconClose />}
                    onClick={() => controller.sortBy(payload, null)}
                  >
                    {m.clearSort}
                  </Menu.Item>
                ) : null}
              </Menu.Group>
            ) : null}
            {canFilter ? (
              <Menu.Group>
                <Menu.Item
                  icon={<IconFilter />}
                  trail={hint ?? undefined}
                  onClick={() => {
                    openingFilter.current = true;
                    controller.openFilter(payload);
                  }}
                >
                  {m.filter}
                </Menu.Item>
                {hint ? (
                  <Menu.Item
                    icon={<IconClose />}
                    onClick={() => filters.setFilter(payload, undefined)}
                  >
                    {m.clearFilter}
                  </Menu.Item>
                ) : null}
              </Menu.Group>
            ) : null}
            {meta?.reorderable !== false ? (
              <Menu.Group>
                <Menu.Item onClick={() => controller.moveColumn(payload, "left")}>
                  {m.moveLeft}
                </Menu.Item>
                <Menu.Item
                  onClick={() => controller.moveColumn(payload, "right")}
                >
                  {m.moveRight}
                </Menu.Item>
                <Menu.Item
                  onClick={() => controller.moveColumn(payload, "start")}
                >
                  {m.moveStart}
                </Menu.Item>
                <Menu.Item onClick={() => controller.moveColumn(payload, "end")}>
                  {m.moveEnd}
                </Menu.Item>
              </Menu.Group>
            ) : null}
            <Menu.Group>
              <Menu.Item
                icon={<IconPin />}
                onClick={() => controller.togglePin(payload)}
              >
                {isPinned ? m.unpinColumn : m.pinColumn}
              </Menu.Item>
              {meta?.resizable !== false ? (
                <Menu.Item
                  icon={<IconFitWidth />}
                  onClick={() => controller.autosize(payload)}
                >
                  {m.fitContent}
                </Menu.Item>
              ) : null}
              {meta?.resizable !== false && sized.has(payload) ? (
                <Menu.Item
                  icon={<IconUndo />}
                  onClick={() => controller.resetWidth(payload)}
                >
                  {m.resetWidth}
                </Menu.Item>
              ) : null}
              {meta?.hideable !== false ? (
                <Menu.Item
                  icon={<IconEyeOff />}
                  onClick={() => controller.hide(payload)}
                >
                  {m.hideColumn}
                </Menu.Item>
              ) : null}
            </Menu.Group>
          </Menu.Popup>
        );
      }}
    </Menu.Root>
  );
}

/** The sort choices: in their own menu, or in the columns menu where a table is very narrow. */
export function SortGroups({
  columns,
  sorting,
  controller,
}: {
  /** The sortable columns. */
  columns: ReadonlyArray<{ id: string; label: string }>;
  sorting: readonly { id: string; desc: boolean }[];
  controller: HeaderController;
}) {
  const m = useDataTableMessages();
  const current = sorting[0];
  const column = current
    ? columns.find((candidate) => candidate.id === current.id)
    : undefined;
  return (
    <>
        <Menu.Group>
          <Menu.GroupLabel>{m.sortBy}</Menu.GroupLabel>
          <Menu.RadioGroup
            value={column?.id ?? ""}
            onValueChange={(value) => {
              const id = value as string;
              const first =
                controller.getColumn(id)?.getFirstSortDir() === "desc";
              controller.sortBy(id, current ? current.desc : first);
            }}
          >
            {columns.map((candidate) => (
              <Menu.RadioItem
                key={candidate.id}
                value={candidate.id}
                closeOnClick={false}
              >
                {candidate.label}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Group>
        <Menu.Group>
          <Menu.RadioGroup
            value={column ? (current?.desc ? "desc" : "asc") : ""}
            onValueChange={(value) => {
              if (column) controller.sortBy(column.id, value === "desc");
            }}
          >
            <Menu.RadioItem
              value="asc"
              disabled={!column}
              closeOnClick={false}
            >
              {m.sortAscending}
            </Menu.RadioItem>
            <Menu.RadioItem
              value="desc"
              disabled={!column}
              closeOnClick={false}
            >
              {m.sortDescending}
            </Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Group>
        <Menu.Group>
          <Menu.Item
            disabled={!column}
            icon={<IconClose />}
            onClick={() => controller.sortBy(column?.id ?? "", null)}
          >
            {m.clearSort}
          </Menu.Item>
        </Menu.Group>
    </>
  );
}

/** Cards have no headers: the same sort, from the toolbar. */
export function CardSortMenu({
  columns,
  sorting,
  controller,
}: {
  /** The sortable columns. */
  columns: ReadonlyArray<{ id: string; label: string }>;
  sorting: readonly { id: string; desc: boolean }[];
  controller: HeaderController;
}) {
  const m = useDataTableMessages();
  const current = sorting[0];
  const column = current
    ? columns.find((candidate) => candidate.id === current.id)
    : undefined;
  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="fa-dt-sort-menu"
            icon={
              !column ? (
                <IconSort />
              ) : current?.desc ? (
                <IconSortDesc />
              ) : (
                <IconSortAsc />
              )
            }
            aria-label={column ? m.sortedBy(column.label) : m.sortBy}
          />
        }
      />
      <Menu.Popup align="end" aria-label={m.sortBy}>
        <SortGroups columns={columns} sorting={sorting} controller={controller} />
      </Menu.Popup>
    </Menu.Root>
  );
}

/** The trailing header button: choose columns, density, reset. */
export function SettingsMenu({
  columns,
  columnGroups,
  userHidden,
  autoHidden,
  density,
  controller,
  expandAll,
  sort,
  compact,
  refresh,
}: {
  /** Load the rows again: the command beside pulling the table down. */
  refresh?: () => void;
  compact?: {
    filters: FilterController;
    toggles: readonly DataTableFilterToggle[];
    count: number;
    countText: string;
    details?: { count: number; expanded: boolean };
    runExport?: (format: "csv" | "tsv") => void;
  };
  /** Very narrow cards: the sort choices, when there is no room for their own button. */
  sort?: ReactNode;
  /** Cards: expand-all, which has no header to live in. */
  expandAll?: { label: string; onToggle: () => void };
  /** Typed column definitions, including rendering, sorting, priorities and filters. */
  columns: ReadonlyArray<SettingsColumnItem>;
  /** Column group definitions for group-level toggles in the Columns menu (#61). */
  columnGroups?: readonly DataTableColumnGroup[];
  userHidden: ReadonlySet<string>;
  autoHidden: ReadonlySet<string>;
  density: DataTableDensity;
  controller: HeaderController;
}) {
  const m = useDataTableMessages();
  const refreshMessages = useMessages(pullRefreshMessages);
  const openingFilter = useRef(false);
  const label = compact ? m.tableOptions : sort ? m.sortColumnsDensity : m.columnsDensity;
  const partitioned = useMemo(
    () => partitionSettingsColumns(columns, columnGroups),
    [columns, columnGroups],
  );
  const renderColumnItem = (column: SettingsColumnItem, indented: boolean) => (
    <Menu.CheckboxItem
      key={column.id}
      className={indented ? "fa-dt-menu-group-item" : undefined}
      checked={!userHidden.has(column.id)}
      disabled={!column.hideable}
      closeOnClick={false}
      onCheckedChange={(checked) =>
        controller.setUserHidden(column.id, !checked)
      }
      trail={
        autoHidden.has(column.id) && !userHidden.has(column.id)
          ? m.inDetails
          : undefined
      }
    >
      {column.label}
    </Menu.CheckboxItem>
  );
  return (
    <Menu.Root onOpenChange={(open) => { if (open) openingFilter.current = false; }}>
      <Menu.Trigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className={compact ? "fa-dt-settings fa-dt-filters-button" : "fa-dt-settings"}
            icon={compact ? <IconSliders /> : <IconColumns />}
            data-filter-count={compact?.count ? compact.countText : undefined}
            aria-description={compact?.count ? m.filterCount(compact.count) : undefined}
            aria-label={label}
          />
        }
      />
      <Menu.Popup
        align="end"
        aria-label={label}
        finalFocus={() => !openingFilter.current}
      >
        {compact ? (
          <Menu.Group>
            {compact.filters.columns.length || compact.toggles.length ? (
              <Menu.Submenu icon={<IconFilter />} label={m.filters} count={compact.count || undefined}>
                <FilterMenuItems controller={compact.filters} toggles={compact.toggles} menuOpening={openingFilter} />
              </Menu.Submenu>
            ) : null}
            {compact.details ? (
              <Menu.CheckboxItem checked={compact.details.expanded} onCheckedChange={controller.toggleExpandAll}>
                {m.moreColumns(compact.details.count)}
              </Menu.CheckboxItem>
            ) : null}
            {compact.runExport ? (
              <Menu.Submenu label={m.export}>
                <Menu.Item onClick={() => compact.runExport?.("csv")}>{m.downloadCsv}</Menu.Item>
                <Menu.Item onClick={() => compact.runExport?.("tsv")}>{m.copyTable}</Menu.Item>
              </Menu.Submenu>
            ) : null}
          </Menu.Group>
        ) : null}
        {refresh ? (
          <Menu.Group>
            <Menu.Item icon={<IconRefresh />} onClick={refresh}>{refreshMessages.refresh}</Menu.Item>
          </Menu.Group>
        ) : null}
        {sort}
        {columns.length ? (
          <Menu.Group>
            <Menu.GroupLabel>{m.columns}</Menu.GroupLabel>
            {partitioned.ungrouped.map((column) =>
              renderColumnItem(column, false),
            )}
            {partitioned.grouped.map((group) => {
              const hideableIds = group.columns
                .filter((col) => col.hideable)
                .map((col) => col.id);
              const visibleCount = group.columns.filter(
                (col) => !userHidden.has(col.id),
              ).length;
              const allVisible = visibleCount === group.columns.length;
              const someVisible = visibleCount > 0 && !allVisible;
              return (
                <div key={group.id} className="fa-dt-menu-group-block">
                  <Menu.CheckboxItem
                    className="fa-dt-menu-group-toggle"
                    checked={allVisible}
                    aria-checked={someVisible ? "mixed" : allVisible}
                    data-indeterminate={someVisible ? "" : undefined}
                    disabled={hideableIds.length === 0}
                    closeOnClick={false}
                    trail={`${visibleCount}/${group.columns.length}`}
                    onCheckedChange={() =>
                      controller.setColumnsHidden(hideableIds, allVisible)
                    }
                  >
                    {group.label}
                  </Menu.CheckboxItem>
                  {group.columns.map((column) =>
                    renderColumnItem(column, true),
                  )}
                </div>
              );
            })}
          </Menu.Group>
        ) : null}
        <Menu.Group>
          <Menu.GroupLabel>{m.density}</Menu.GroupLabel>
          <Menu.RadioGroup
            value={density}
            onValueChange={(value) =>
              controller.setDensity(value as DataTableDensity)
            }
          >
            {(["comfortable", "compact"] as const).map((value) => (
              <Menu.RadioItem key={value} value={value} closeOnClick={false}>
                {value === "comfortable" ? m.comfortable : m.compact}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Group>
        {expandAll ? (
          <Menu.Group>
            <Menu.Item onClick={expandAll.onToggle}>{expandAll.label}</Menu.Item>
          </Menu.Group>
        ) : null}
        {columns.length ? (
          <Menu.Group>
            <Menu.Item icon={<IconUndo />} onClick={controller.resetColumns}>
              {m.resetColumns}
            </Menu.Item>
          </Menu.Group>
        ) : null}
      </Menu.Popup>
    </Menu.Root>
  );
}
