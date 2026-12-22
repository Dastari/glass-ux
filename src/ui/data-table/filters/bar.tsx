import { useDataTableMessages } from "../use-messages.js";
import {
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { IconClose, IconFilter, IconSearch } from "../../../icons/generated/icons.js";
import { useElementSize } from "../../../lib/use-element-size.js";
import { Button } from "../../button/index.js";
import { Menu } from "../../menu/index.js";
import { Popover } from "../../popover/index.js";
import { TruncatedText } from "../../truncated-text/index.js";
import {
  ToolbarSearch,
  type ToolbarSearchBinding,
} from "../search/toolbar-search.js";
import type { DataTableFilterToggle } from "../types.js";
import type { RemoveChip } from "./chip-removal.js";
import type { ActiveFilter, FilterController } from "./controller.js";
import { FILTER_LINES, wrapLines } from "./wrap.js";
import { remPx } from "../../../lib/rem.js";

/** The search field's width (rem), mirrored from search.css (`.fa-dt-search` --_w). */
const SEARCH_FIELD_REM = 16;
/** Room the chips need beside the field before it gives way to an icon: about one folded chip. */
const CHIP_ROOM_REM = 7;
/** The "Search: …" chip's share of a narrow line (search.css caps it at 12rem, past this it truncates). */
const SEARCH_CHIP_REM = 8;
/** Below this room a single filter chip folds into "1 filter" instead of truncating. */
const SINGLE_CHIP_MIN_REM = 8;

/** One active filter: the summary opens its editor here; ✕ removes it. */
function FilterChip({
  filter,
  controller,
  onRemove,
  onOpen,
  anchor,
}: {
  filter: ActiveFilter;
  controller: FilterController;
  onRemove: RemoveChip;
  /** Called before the editor opens (the folded list closes itself). */
  onOpen?: () => void;
  /** Where the editor anchors and focus returns, when not this chip (the "N filters" chip). */
  anchor?: () => HTMLElement | null;
}) {
  const m = useDataTableMessages();
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <span ref={ref} className="fa-dt-filter-chip" data-chip={`filter:${filter.column.id}`} data-col={filter.column.key}>
      <button
        type="button"
        className="fa-dt-filter-chip-body fa-pressable"
        aria-label={m.editFilter(filter.summary)}
        aria-haspopup="dialog"
        onClick={(event: ReactMouseEvent<HTMLButtonElement>) => {
          onOpen?.();
          const elsewhere = anchor?.();
          if (elsewhere)
            controller.open(filter.column.id, elsewhere, elsewhere);
          else
            controller.open(filter.column.id, ref.current, event.currentTarget);
        }}
      >
        <TruncatedText className="fa-dt-filter-chip-label">
          {filter.summary}
        </TruncatedText>
      </button>
      <Button
        variant="ghost"
        size="xs"
        shape="circle"
        className="fa-dt-filter-chip-remove"
        icon={<IconClose />}
        aria-label={m.removeFilter(filter.summary)}
        onClick={(event) =>
          onRemove(event.currentTarget, () =>
            controller.setFilter(filter.column.id, undefined),
          )
        }
      />
    </span>
  );
}

/** A toggle that is on, as a chip: its summary opens nothing; ✕ turns it off. */
function ToggleChip({ toggle, onRemove }: { toggle: DataTableFilterToggle; onRemove: RemoveChip }) {
  const m = useDataTableMessages();
  return (
    <span className="fa-dt-filter-chip" data-chip={`toggle:${toggle.id}`} data-toggle={toggle.id}>
      <span className="fa-dt-filter-chip-body">
        <TruncatedText className="fa-dt-filter-chip-label">
          {toggle.summary ?? toggle.label}
        </TruncatedText>
      </span>
      <Button
        variant="ghost"
        size="xs"
        shape="circle"
        className="fa-dt-filter-chip-remove"
        icon={<IconClose />}
        aria-label={m.removeFilter(toggle.summary ?? toggle.label)}
        onClick={(event) =>
          onRemove(event.currentTarget, () => toggle.onCheckedChange(false))
        }
      />
    </span>
  );
}

/** The chips' summaries, for the hidden twin and the measuring key. */
function chipSummaries(
  active: readonly ActiveFilter[],
  toggles: readonly DataTableFilterToggle[],
) {
  return [
    ...active.map((filter) => ({
      key: filter.column.id,
      summary: filter.summary,
    })),
    ...toggles.map((toggle) => ({
      key: `toggle:${toggle.id}`,
      summary: toggle.summary,
    })),
  ];
}

/** The hidden twin of the chips, at their full widths. */
function ChipMeasure({ ref, chips }: {
  ref: Ref<HTMLDivElement>;
  chips: ReturnType<typeof chipSummaries>;
}) {
  return (
    <div ref={ref} className="fa-dt-filter-measure" aria-hidden>
      {chips.map((chip) => (
        <span key={chip.key} className="fa-dt-filter-chip" data-measure="">
          <span className="fa-dt-filter-chip-body">
            <span className="fa-dt-filter-chip-label">{chip.summary}</span>
          </span>
          <span className="fa-dt-filter-chip-remove-space" />
        </span>
      ))}
    </div>
  );
}

/** One list item per active filter and toggle. */
function ChipItems({ active, toggles, controller, onRemove, onOpen, anchor }: {
  active: readonly ActiveFilter[];
  toggles: readonly DataTableFilterToggle[];
  controller: FilterController;
  onRemove: RemoveChip;
  onOpen?: () => void;
  anchor?: () => HTMLElement | null;
}) {
  return (
    <>
      {active.map((filter) => (
        <span key={filter.column.id} role="listitem" className="fa-dt-filter-item">
          <FilterChip
            filter={filter}
            controller={controller}
            onRemove={onRemove}
            onOpen={onOpen}
            anchor={anchor}
          />
        </span>
      ))}
      {toggles.map((toggle) => (
        <span key={`toggle:${toggle.id}`} role="listitem" className="fa-dt-filter-item">
          <ToggleChip toggle={toggle} onRemove={onRemove} />
        </span>
      ))}
    </>
  );
}

/** The folded chips: "4 filters", which lists them with Clear filters. */
function FoldedChips({ active, toggles, controller, onRemove, onClear }: {
  active: readonly ActiveFilter[];
  toggles: readonly DataTableFilterToggle[];
  controller: FilterController;
  onRemove: RemoveChip;
  onClear: () => void;
}) {
  const m = useDataTableMessages();
  const [listOpen, setListOpen] = useState(false);
  const countRef = useRef<HTMLButtonElement>(null);
  const count = active.length + toggles.length;
  return (
    <span role="listitem" className="fa-dt-filter-item">
      <Popover.Root open={listOpen} onOpenChange={setListOpen}>
        <Popover.Trigger
          render={
            <button
              ref={countRef}
              type="button"
              className="fa-dt-filter-chip fa-dt-filter-chip-body fa-dt-filter-count fa-pressable"
              aria-label={m.showAllFilters(count)}
            >
              <IconFilter />
              <span className="fa-dt-filter-chip-label">
                {m.filterCount(count)}
              </span>
            </button>
          }
        />
        <Popover.Popup
          size="md"
          align="start"
          aria-label={m.activeFilters}
          className="fa-dt-filter-list-popover"
        >
          <div className="fa-dt-filter-list" role="list">
            <ChipItems
              active={active}
              toggles={toggles}
              controller={controller}
              onRemove={onRemove}
              onOpen={() => setListOpen(false)}
              anchor={() => countRef.current}
            />
          </div>
          {/* Folded, Clear filters lives here (and in the Filters menu), off the line. */}
          <Button
            size="sm"
            variant="ghost"
            className="fa-dt-filter-list-clear"
            onClick={() => {
              setListOpen(false);
              onClear();
            }}
          >
            {m.clearFilters}
          </Button>
        </Popover.Popup>
      </Popover.Root>
    </span>
  );
}

/**
 * The active search and filters by name on a line of their own (`toolbarMode="compact"`, whose
 * controls are icons): the chips wrap to FILTER_LINES, then fold into one count. Nothing active
 * takes no room.
 */
export function ActiveFilterLine(props: ActiveFilterLineProps) {
  const any =
    props.search?.value ||
    props.controller.active.length ||
    props.toggles.some((toggle) => toggle.checked && toggle.summary);
  return any ? <FilterLine {...props} /> : null;
}

interface ActiveFilterLineProps {
  controller: FilterController;
  toggles: readonly DataTableFilterToggle[];
  search?: ToolbarSearchBinding;
  onRemove: RemoveChip;
}

function FilterLine({ controller, toggles, search, onRemove }: ActiveFilterLineProps) {
  const m = useDataTableMessages();
  const lineRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(lineRef);
  const [folded, setFolded] = useState(false);
  const { active } = controller;
  const onToggles = toggles.filter((toggle) => toggle.checked && toggle.summary);
  const chips = chipSummaries(active, onToggles);
  const query = search?.value ?? "";
  const summary = query ? m.searchSummary(query) : "";
  const summaryKey = [summary, ...chips.map((chip) => chip.summary)].join("\u0000");
  useLayoutEffect(() => {
    const line = lineRef.current;
    const layer = measureRef.current;
    if (!line || !layer || width === 0) return;
    const gap = Number.parseFloat(getComputedStyle(line).columnGap) || 0;
    const widths = [...layer.children].map((node) => node.getBoundingClientRect().width);
    // The search keeps its name either way, so only filters fold.
    setFolded(chips.length > 1 && wrapLines(widths, gap, width) > FILTER_LINES);
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- summaryKey: re-measure when the chips change
  }, [width, summaryKey, chips.length]);
  return (
    <div ref={lineRef} className="fa-dt-filter-line" role="list" aria-label={m.activeFilters}>
      <ChipMeasure
        ref={measureRef}
        chips={query ? [{ key: "search", summary }, ...chips] : chips}
      />
      {query ? (
        <span role="listitem" className="fa-dt-filter-item">
          <span className="fa-dt-filter-chip" data-chip="search">
            <button
              type="button"
              className="fa-dt-filter-chip-body fa-pressable"
              aria-label={m.editSearch(query)}
              onClick={() => search?.handle?.current?.focus()}
            >
              <IconSearch />
              <TruncatedText className="fa-dt-filter-chip-label">{summary}</TruncatedText>
            </button>
            <Button
              variant="ghost"
              size="xs"
              shape="circle"
              className="fa-dt-filter-chip-remove"
              icon={<IconClose />}
              aria-label={m.clearSearch}
              onClick={(event) =>
                onRemove(event.currentTarget, () => search?.onChange(""))
              }
            />
          </span>
        </span>
      ) : null}
      {folded ? (
        <FoldedChips
          active={active}
          toggles={onToggles}
          controller={controller}
          onRemove={onRemove}
          onClear={() => clearFilters(controller, toggles)}
        />
      ) : (
        <ChipItems
          active={active}
          toggles={onToggles}
          controller={controller}
          onRemove={onRemove}
        />
      )}
    </div>
  );
}

const NO_TOGGLES: readonly DataTableFilterToggle[] = [];

/**
 * The toolbar strip (R16.7, R16.8): the search field, a Filters button listing every
 * filterable column (hidden ones too) and any on/off toggles ("Show hidden"), a chip per
 * active filter and Clear filters. Chips stay on one line; when they do not fit, they fold
 * into one "N filters" chip that lists them, with Clear filters. When the field and room
 * for the chips do not fit, the field gives way to an icon button (or a "Search: …" chip
 * while a query is active) that opens it over the line. The strip's height never changes.
 * With `line`, chips that do not fit take up to FILTER_LINES lines of their own under the
 * whole toolbar, `end` included, before they fold.
 */
export function FilterBar({
  controller,
  toggles = NO_TOGGLES,
  search,
  compact = false,
  plain = false,
  line = false,
  end,
  onRemove,
}: {
  controller: FilterController;
  onRemove: RemoveChip;
  /** Filters and an idle search as plain icons, like the table's other tools (phones). */
  plain?: boolean;
  /** Chips that do not fit beside the controls take their own line before they fold. */
  line?: boolean;
  /** The table's own tools, which close the toolbar line. */
  end?: ReactNode;
  toggles?: readonly DataTableFilterToggle[];
  /** Search definition or controlled search value. */
  search?: ToolbarSearchBinding;
  /**
   * A narrow table: Filters is icon-only and an idle search reserves nothing, so the strip's fixed
   * parts fit beside the table's own tools instead of running under them.
   */
  compact?: boolean;
}) {
  const m = useDataTableMessages();
  const { columns } = controller;
  const hasFilters = columns.length > 0 || toggles.length > 0;
  const onToggles = toggles.filter(
    (toggle) => toggle.checked && toggle.summary,
  );
  const anyOn =
    controller.active.length > 0 || toggles.some((toggle) => toggle.checked);
  // Toggles that are on count as active filters for the strip (chips, the fold, Clear).
  const active = controller.active;
  const chipCount = active.length + onToggles.length;
  const clearAll = () => clearFilters(controller, toggles);
  const barRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(barRef);
  const [place, setPlace] = useState<"beside" | "below" | "folded">("beside");
  const [clearFits, setClearFits] = useState(true);
  const [narrow, setNarrow] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const menuOpening = useRef(false);
  const chipList = chipSummaries(active, onToggles);
  const summaryKey = chipList.map((chip) => chip.summary).join("\u0000");
  const searchOpen = narrow && expanded;
  const query = search?.value ?? "";
  const hasSearch = Boolean(search);

  // Clear filters leaves the line while the chips are folded (it moves into their list), so
  // its width is remembered from when it was last drawn.
  const clearWidth = useRef(0);

  useLayoutEffect(() => {
    const bar = barRef.current;
    const layer = measureRef.current;
    const strip = stripRef.current;
    // While the field is open over the line, the line underneath keeps its last layout.
    if (!bar || !layer || !strip || width === 0 || searchOpen) return;
    const slot = searchRef.current;
    const rem = remPx();
    const barGap = Number.parseFloat(getComputedStyle(bar).columnGap) || 0;
    const widthOf = (element: Element) => element.getBoundingClientRect().width;
    const clear = bar.querySelector(":scope > .fa-dt-filters-clear");
    if (clear) clearWidth.current = widthOf(clear);
    // The controls always on the line (Filters), then Clear filters as if the chips showed.
    // Named, not every child: an open menu adds focus guards beside its trigger.
    const filtersButton = bar.querySelector(":scope > .fa-dt-filters-button");
    const fixed = filtersButton ? widthOf(filtersButton) + barGap : 0;
    const clearSpan = anyOn ? clearWidth.current + barGap : 0;
    if (hasSearch) {
      const needed =
        fixed +
        clearSpan +
        SEARCH_FIELD_REM * rem +
        barGap +
        (chipCount ? CHIP_ROOM_REM * rem + barGap : 0);
      // Wrapping the trailing tools frees a whole line. Keep the chip if bringing
      // back the field would leave no room for those tools on the same line.
      const tools = bar.nextElementSibling;
      const fieldRoom = query && tools?.classList.contains("fa-dt-toolbar-end")
        ? Math.min(width, widthOf(bar.parentElement!) - widthOf(tools) - barGap)
        : width;
      const nextNarrow = fieldRoom < needed - 0.5;
      if (nextNarrow !== narrow) {
        // Measure the chips again once the field (or its button) is drawn.
        setNarrow(nextNarrow);
        if (!nextNarrow) setExpanded(false);
        return;
      }
    }
    // The room the chips may take: the bar less its other controls and gaps. On a narrow
    // line the "Search: …" chip keeps a fixed share (it truncates past it), so the fold never
    // depends on how far the search chip shrank.
    const slotSpan = !slot
      ? 0
      : narrow && query
        ? SEARCH_CHIP_REM * rem + barGap
        : widthOf(slot) + barGap;
    const available = width - fixed - clearSpan - slotSpan;
    const chips = [...layer.children].map((node) => widthOf(node));
    const gap = Number.parseFloat(getComputedStyle(strip).columnGap) || 0;
    const total =
      chips.reduce((sum, chip) => sum + chip, 0) +
      gap * Math.max(0, chips.length - 1);
    const over = total > available + 0.5;
    if (line) {
      const room = bar.parentElement?.clientWidth ?? width;
      setPlace(
        !over
          ? "beside"
          : wrapLines(chips, gap, room) <= FILTER_LINES
            ? "below"
            : "folded",
      );
      // The chips are elsewhere: Clear filters needs only its own room.
      setClearFits(width - fixed - slotSpan >= clearWidth.current);
      return;
    }
    // Several chips fold as soon as they do not fit; a single one truncates, and folds only
    // when too little of it would show.
    const folds =
      chips.length > 1
        ? over
        : chips.length === 1 && over && available < SINGLE_CHIP_MIN_REM * rem;
    setPlace(folds ? "folded" : "beside");
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- summaryKey and the query: re-measure when the chips change
  }, [
    width,
    summaryKey,
    narrow,
    searchOpen,
    query,
    hasSearch,
    chipCount,
    anyOn,
    line,
    clearFits,
  ]);

  const collapsed = place === "folded" && chipCount > 0;
  const below = place === "below" && chipCount > 0;

  return (
    <>
    <div
      ref={barRef}
      className="fa-dt-filterbar"
      data-compact={compact ? "" : undefined}
      data-query={query && !searchOpen ? "" : undefined}
      data-search={
        search
          ? searchOpen
            ? "open"
            : narrow
              ? "collapsed"
              : "field"
          : undefined
      }
    >
      {search ? (
        <ToolbarSearch
          ref={searchRef}
          binding={search}
          narrow={narrow}
          expanded={expanded}
          onExpandedChange={setExpanded}
          plain={plain}
        />
      ) : null}
      {hasFilters ? (
        <Menu.Root
          onOpenChange={(open) => {
            if (open) menuOpening.current = false;
          }}
        >
          <Menu.Trigger
            render={
              <Button
                size="sm"
                variant={plain ? "ghost" : "secondary"}
                className="fa-dt-filters-button"
                icon={<IconFilter />}
                aria-label={compact ? m.filters : undefined}
              >
                {compact ? undefined : m.filters}
              </Button>
            }
          />
          <Menu.Popup
            align="start"
            aria-label={m.filters}
            finalFocus={() => !menuOpening.current}
          >
            <FilterMenuItems controller={controller} toggles={toggles} menuOpening={menuOpening} />
          </Menu.Popup>
        </Menu.Root>
      ) : null}

      <div
        ref={stripRef}
        className="fa-dt-filter-chips"
        role={below ? undefined : "list"}
        aria-label={below ? undefined : m.activeFilters}
      >
        <ChipMeasure ref={measureRef} chips={chipList} />
        {below ? null : collapsed ? (
          <FoldedChips
            active={active}
            toggles={onToggles}
            controller={controller}
            onRemove={onRemove}
            onClear={clearAll}
          />
        ) : (
          <ChipItems
            active={active}
            toggles={onToggles}
            controller={controller}
            onRemove={onRemove}
          />
        )}
      </div>
      {anyOn && !collapsed && (!below || clearFits) ? (
        <Button
          size="sm"
          variant="ghost"
          className="fa-dt-filters-clear"
          onClick={clearAll}
        >
          {m.clearFilters}
        </Button>
      ) : null}
    </div>
    {end}
    {below ? (
      <div className="fa-dt-filter-line" role="list" aria-label={m.activeFilters}>
        <ChipItems
          active={active}
          toggles={onToggles}
          controller={controller}
          onRemove={onRemove}
        />
      </div>
    ) : null}
    </>
  );
}


/** Shared by the toolbar and the compact table options menu. */
export function FilterMenuItems({ controller, toggles, menuOpening }: {
  controller: FilterController;
  toggles: readonly DataTableFilterToggle[];
  menuOpening: { current: boolean };
}) {
  const m = useDataTableMessages();
  const { columns } = controller;
  const anyOn = controller.active.length > 0 || toggles.some((toggle) => toggle.checked);
  return (
    <>
      {columns.length ? (
        <Menu.Group>
          {columns.map((column) => (
            <Menu.Item
              key={column.id}
              icon={<IconFilter />}
              trail={controller.hintOf(column.id) ?? undefined}
              onClick={() => {
                menuOpening.current = true;
                const button = controller.filtersButton();
                controller.open(column.id, button, button);
              }}
            >
              {column.label}
            </Menu.Item>
          ))}
        </Menu.Group>
      ) : null}
      {toggles.length ? (
        <Menu.Group>
          {toggles.map((toggle) => (
            <Menu.CheckboxItem
              key={toggle.id}
              checked={toggle.checked}
              onCheckedChange={(checked) =>
                toggle.onCheckedChange(checked)
              }
              closeOnClick={false}
            >
              {toggle.label}
            </Menu.CheckboxItem>
          ))}
        </Menu.Group>
      ) : null}
      {anyOn ? (
        <Menu.Group>
          <Menu.Item icon={<IconClose />} onClick={() => clearFilters(controller, toggles)}>
            {m.clearFilters}
          </Menu.Item>
        </Menu.Group>
      ) : null}
    </>
  );
}

function clearFilters(controller: FilterController, toggles: readonly DataTableFilterToggle[]) {
  for (const toggle of toggles)
    if (toggle.checked) toggle.onCheckedChange(false);
  controller.clearAll();
}
