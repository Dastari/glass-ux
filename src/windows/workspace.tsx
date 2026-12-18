import { useMessages } from "../lib/i18n/index.js"
import { windowsMessages } from "./messages.js"
/**
 * The workspace: everything in it is a window (R5.3, R14).
 *
 *   primary    the routed view, in column 0 (or the whole stage when nothing is tiled)
 *   tiled      columns beside the primary, divided by draggable split handles
 *   floating   over the tiled layer, free or snapped to a zone, z-ordered
 *   maximised  fills the stage
 *   minimised  mounted but hidden and inert (state kept, work paused); listed in the dock
 *   sheet      phones: the focused window covers the screen; a switcher lists the rest
 *
 * Geometry is CSS: fractional rectangles become container-unit maths against the stage
 * (a size container), so windows render correctly on the first frame and follow resizes
 * without measuring. Only the column count is measured.
 */
import { readingKey } from "../lib/direction.js";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { Menu } from "../ui/menu/index.js";
import { describeWindow } from "./registry.js";
import { IconColumns, IconWindows } from "../icons/generated/icons.js";
import { cx } from "../lib/cx.js";
import { useFlip } from "../lib/flip.js";
import { observeElementSize } from "../lib/resize-observer.js";
import { PHONE_QUERY, useMediaQuery } from "../lib/use-media-query.js";
import { Button } from "../ui/button/index.js";
import { KeymapContext } from "../ui/keymap/context.js";
import { keymapClaims, type ShortcutCommand } from "../ui/keymap/dispatcher.js";
import { createDragStore, type DragStore } from "./drag.js";
import { Dock, WindowSwitcher } from "./dock.js";
import { DEFAULT_SPLITS, SNAP_LAYOUTS, SNAP_ZONES, assignTiles, clamp, fracVars, maxTileColumns, orderTiles, type FracRect } from "./geometry.js";
import {
  ManagedWindow,
  WorkspaceLinkContext,
  type WorkspaceLink,
} from "./managed-window.js";
import { WindowScopeProvider, type WindowScopes } from "./scope.js";
import {
  useFocusedWindowId,
  useWindowManager,
  useWindowState,
  useWindows,
} from "./react.js";
import type { WindowManager } from "./store.js";
import {
  PRIMARY_WINDOW_ID,
  isDockPosition,
  type DockCoordinates,
  type DockPosition,
  type WindowEntry,
} from "./types.js";
import { WindowFrame } from "./window-frame.js";
import { remPx } from "../lib/rem.js";

/** Narrowest a tiled column may become, in rem. */
const MIN_COLUMN_REM = 22;
const FULL: FracRect = { x: 0, y: 0, w: 1, h: 1 };
/** Where a window dropped on "beside the page" will go: the column after the primary. */
const TILE_PREVIEW: FracRect = { x: 0.5, y: 0, w: 0.5, h: 1 };

/** Default command ids `Workspace` registers when inside a `KeymapProvider`. */
export const WORKSPACE_SHORTCUT_IDS = {
  snapLeft: "window.snapLeft",
  snapRight: "window.snapRight",
  maximise: "window.maximise",
  restoreOrMinimise: "window.restoreOrMinimise",
  tile: "window.tile",
  nextWindow: "window.next",
  previousWindow: "window.previous",
} as const;

/** Command ids for `Workspace`'s keyboard window actions, used when customising `shortcuts`. */
export type WorkspaceShortcutIds = {
  readonly snapLeft: string;
  readonly snapRight: string;
  readonly maximise: string;
  readonly restoreOrMinimise: string;
  readonly tile: string;
  readonly nextWindow: string;
  readonly previousWindow: string;
};

export interface WorkspaceProps {
  /** Window frame treatment for sheets. Auto drops the rim and shadow on touch phones. Desktop windows keep their frames. */
  sheetPresentation?: "auto" | "framed" | "fullscreen";
  /** The routed view. Render EntityHeader, WindowFrame.Body and WindowFrame.StatusBar. */
  primary: ReactNode;
  /** Accessible name for the primary window, normally the entity or page title. */
  primaryLabel: string;
  /** Show the dock of open windows (default true). */
  dock?: boolean;
  /** Controlled dock placement (`"bottom"`, `"top"`, `"left"`, `"right"`, or `"floating"`). */
  dockPosition?: DockPosition;
  /** Initial dock placement when uncontrolled (default `"bottom"`). */
  defaultDockPosition?: DockPosition;
  /** Called when the person repositions the dock (via drag handle or dock menu). */
  onDockPositionChange?: (position: DockPosition) => void;
  /**
   * Keep the dock track space reserved even while no windows are open (default `false`), so
   * opening the first window or closing the last never shifts the primary workspace.
   */
  dockReserveSpace?: boolean;
  /**
   * Maximum tiled columns (including the primary view when `reservePrimary` is true). When
   * omitted, the viewport and stage width choose 1, 2 or 3 columns; pass `3` to allow three
   * columns whenever the stage is wide enough.
   */
  maxColumns?: 1 | 2 | 3;
  /** Controlled layout preference. Side by side uses up to three columns where space permits. */
  arrangement?: "auto" | "side-by-side" | "stacked";
  /** Called when a layout is chosen in the dock. */
  onArrangementChange?: (value: "auto" | "side-by-side" | "stacked") => void;
  /** Called when moving a tile to the front. Supply with tileOrder for controlled ordering. */
  onTileOrderChange?: (ids: readonly string[]) => void;
  /**
   * Keep a column for the primary view beside tiled windows (default true). When false, tiled
   * windows fill the stage and the primary view shows only while none is tiled: for a page
   * that is entirely windows, such as a dashboard. Phone sheets are unchanged.
   */
  reservePrimary?: boolean;
  /**
   * Preferred order of tiled windows by id, from the start of the stage; unlisted windows
   * follow in the order they were opened. A window closed and reopened returns to its place.
   * Floating windows and the dock are unaffected.
   */
  tileOrder?: readonly string[];
  /**
   * The tenant scope the user is in and how to draw one (R14.4). Windows from another scope
   * show its chip in their app bar, and the dock groups windows by scope. Omit for a
   * product without scopes.
   */
  scopes?: WindowScopes;
  /**
   * Built-in window keyboard shortcuts (`Ctrl+Alt+Arrow*`). Default `true`: registers with an
   * enclosing `KeymapProvider` (using `WORKSPACE_SHORTCUT_IDS`) so they can be rebound, unbound
   * and listed in help, or falls back to a `window` keydown listener when no provider is above.
   * Pass an object to override the command ids, or `false` to disable them.
   */
  shortcuts?: boolean | Partial<WorkspaceShortcutIds>;
  className?: string;
}

interface StageMetrics {
  /** Available width or named width tier. */
  width: number;
  /** Available height used for the component’s size tier. */
  height: number;
  /** --gap-panels in CSS pixels. */
  gap: number;
  /** The root font size (follows --ui-scale). */
  rem: number;
}

const NO_METRICS: StageMetrics = { width: 0, height: 0, gap: 16, rem: 16 };
const stageMetrics = new WeakMap<Element, StageMetrics>();

function readMetrics(stage: HTMLElement): StageMetrics {
  const rem = remPx(stage.ownerDocument);
  const box = stage.getBoundingClientRect();
  return {
    width: box.width,
    height: box.height,
    gap: Number.parseFloat(getComputedStyle(stage).columnGap) || rem,
    rem,
  };
}

/** The stage's size, panel gap and rem, observed with a ResizeObserver. */
function useStageMetrics(stage: HTMLElement | null): StageMetrics {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!stage) return () => {};
      const update = (announce: boolean) => {
        const next = readMetrics(stage);
        const previous = stageMetrics.get(stage);
        if (
          previous &&
          previous.width === next.width &&
          previous.height === next.height &&
          previous.gap === next.gap &&
          previous.rem === next.rem
        )
          return;
        stageMetrics.set(stage, next);
        if (announce) notify();
      };
      update(false);
      return observeElementSize(stage, () => update(true));
    },
    [stage],
  );
  return useSyncExternalStore(
    subscribe,
    () => (stage ? (stageMetrics.get(stage) ?? NO_METRICS) : NO_METRICS),
    () => NO_METRICS,
  );
}

function useViewportWidth() {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener("resize", notify);
      return () => window.removeEventListener("resize", notify);
    },
    () => window.innerWidth,
    () => 1920,
  );
}

function columnVars(
  column: number,
  columns: number,
  row: number,
  rows: number,
): Record<string, string | number> {
  return {
    "--_fx": `var(--_d${column})`,
    "--_fw": `calc(var(--_d${column + 1}) - var(--_d${column}))`,
    "--_fy": row / rows,
    "--_fh": 1 / rows,
    "--_gl": column > 0 ? 1 : 0,
    "--_gr": column < columns - 1 ? 1 : 0,
    "--_gt": row > 0 ? 1 : 0,
    "--_gb": row < rows - 1 ? 1 : 0,
  };
}

type Arrangement = NonNullable<WorkspaceProps["arrangement"]>;
interface TilePrefs { layout?: Arrangement; order?: readonly string[] }

function readTiles(key: string | null): TilePrefs {
  if (!key) return {};
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
    return {
      layout: ["auto", "side-by-side", "stacked"].includes(saved.layout) ? saved.layout : undefined,
      order: Array.isArray(saved.order) && saved.order.every((id: unknown) => typeof id === "string") ? saved.order : undefined,
    };
  } catch {
    return {};
  }
}

interface DockPrefs {
  position?: DockPosition;
  floatingPosition?: DockCoordinates;
}

function readDockPrefs(key: string): DockPrefs | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as Record<string, unknown>;
    const position = isDockPosition(record.position) ? record.position : undefined;
    const fp = record.floatingPosition as Record<string, unknown> | undefined;
    const floatingPosition =
      fp &&
      typeof fp === "object" &&
      typeof fp.x === "number" &&
      Number.isFinite(fp.x) &&
      typeof fp.y === "number" &&
      Number.isFinite(fp.y)
        ? { x: fp.x, y: fp.y }
        : undefined;
    return { position, floatingPosition };
  } catch {
    return null;
  }
}

function writeDockPrefs(key: string, prefs: DockPrefs) {
  try {
    localStorage.setItem(key, JSON.stringify(prefs));
  } catch {
    // Storage full or unavailable.
  }
}

/**
 * The windowed workspace: the routed `primary` view plus every open window from the
 * enclosing `WindowManagerProvider`, tiled, floating or maximised, with the dock. On phones
 * the focused window covers the screen and a switcher lists the rest. Reports its size to the
 * manager so new windows are placed inside it.
 */
export function Workspace({
  sheetPresentation = "auto",
  primary,
  primaryLabel,
  dock = true,
  dockPosition: controlledDockPosition,
  defaultDockPosition = "bottom",
  onDockPositionChange,
  dockReserveSpace = false,
  maxColumns: maxColumnsProp,
  arrangement: controlledArrangement,
  onArrangementChange,
  onTileOrderChange,
  reservePrimary = true,
  tileOrder,
  scopes,
  shortcuts = true,
  className,
}: WorkspaceProps) {
  const messages = useMessages(windowsMessages)

  const manager = useWindowManager();
  const windows = useWindows();
  const focusedId = useFocusedWindowId();
  const splits = useWindowState((state) => state.splits);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  // A stable ref: an inline one is a new function each render, so React detaches it (null)
  // and attaches it again on every commit, and setting state from it re-renders without end
  // (React #185 on a route change, #35).
  const attachStage = useCallback((element: HTMLDivElement | null) => {
    stageRef.current = element;
    setStage(element);
  }, []);
  const metrics = useStageMetrics(stage);
  const size = metrics;
  const viewport = useViewportWidth();
  const sheet = useMediaQuery(PHONE_QUERY);
  const drag = useMemo(() => createDragStore(), []);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [uncontrolledDockPosition, setUncontrolledDockPosition] =
    useState<DockPosition>(defaultDockPosition);
  const [floatingDockPosition, setFloatingDockPosition] =
    useState<DockCoordinates | null>(null);

  const dockStorageKey = manager.options.storageKey
    ? `${manager.options.storageKey}:dock`
    : null;
  const dockReadOnly = Boolean(manager.options.readOnly);

  useEffect(() => {
    if (!dockStorageKey) return;
    const saved = readDockPrefs(dockStorageKey);
    if (!saved) return;
    if (saved.position && controlledDockPosition === undefined) {
      setUncontrolledDockPosition(saved.position);
    }
    if (saved.floatingPosition) {
      setFloatingDockPosition(saved.floatingPosition);
    }
  }, [dockStorageKey, controlledDockPosition]);

  const activeDockPosition: DockPosition = sheet
    ? "bottom"
    : (controlledDockPosition ?? uncontrolledDockPosition);
  const canRepositionDock =
    !sheet &&
    (controlledDockPosition === undefined || Boolean(onDockPositionChange));

  const handleDockPositionChange = useCallback(
    (next: DockPosition) => {
      if (controlledDockPosition === undefined) {
        setUncontrolledDockPosition(next);
      }
      if (dockStorageKey && !dockReadOnly) {
        writeDockPrefs(dockStorageKey, {
          position: next,
          floatingPosition: floatingDockPosition ?? undefined,
        });
      }
      onDockPositionChange?.(next);
    },
    [
      controlledDockPosition,
      dockStorageKey,
      dockReadOnly,
      floatingDockPosition,
      onDockPositionChange,
    ],
  );

  const handleFloatingDockPositionChange = useCallback(
    (next: DockCoordinates) => {
      setFloatingDockPosition(next);
      if (dockStorageKey && !dockReadOnly) {
        writeDockPrefs(dockStorageKey, {
          position: activeDockPosition,
          floatingPosition: next,
        });
      }
    },
    [dockStorageKey, dockReadOnly, activeDockPosition],
  );

  useEffect(
    () => manager.setWorkspaceSize(size.width, size.height),
    [manager, size.width, size.height],
  );
  // Geometry animates only after the first layout, so restoring a layout never sweeps in.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  useWindowShortcuts(manager, shortcuts);

  const tileKey = manager.options.storageKey ? manager.options.storageKey + ":tiles" : null;
  const [tiles, setTiles] = useState<TilePrefs>({});
  useEffect(() => setTiles(readTiles(tileKey)), [tileKey]);
  function saveTiles(change: TilePrefs) {
    const next = { ...tiles, ...change };
    setTiles(next);
    if (tileKey && !dockReadOnly) {
      try { localStorage.setItem(tileKey, JSON.stringify(next)); }
      catch { /* Keep the in-memory choice when storage is unavailable. */ }
    }
  }
  const arrangement = controlledArrangement ?? tiles.layout ?? "auto";
  const visible = windows.filter((entry) => !entry.poppedOut);
  const tiledIds = orderTiles(
    visible
      .filter((entry) => entry.layout === "tiled" && !entry.minimised)
      .map((entry) => entry.id),
    tileOrder ?? tiles.order,
  );
  const maxColumns =
    sheet || size.width === 0
      ? 1
      : maxTileColumns(
          viewport,
          size.width,
          MIN_COLUMN_REM * metrics.rem,
          metrics.gap,
          arrangement === "stacked"
            ? Math.min(maxColumnsProp ?? 3, reservePrimary ? 2 : 1) as 1 | 2
            : maxColumnsProp ?? (arrangement === "side-by-side" ? 3 : undefined),
        );
  // Phones keep the primary view and its sheet navigation as they are.
  const reserve = reservePrimary || sheet;
  const { columns, slots } = assignTiles(tiledIds, maxColumns, reserve);
  // Without a reserved column the tiles cover the stage; the primary view is the fallback.
  const primaryCovered = !reserve && slots.size > 0;
  // Clamp only the displayed split. A wider stage restores the user's original widths.
  // Outer columns lose half a gap, interior columns lose a full one.
  const edge = size.width ? (MIN_COLUMN_REM * metrics.rem + metrics.gap / 2) / size.width : 0;
  const middle = size.width ? (MIN_COLUMN_REM * metrics.rem + metrics.gap) / size.width : 0;
  const dividers: number[] = [];
  if (columns >= 2) {
    const saved = splits[columns === 2 ? "2" : "3"];
    for (let i = 0; i < columns - 1; i++) {
      const min = i === 0 ? edge : dividers[i - 1]! + middle;
      const max = 1 - edge - (columns - 2 - i) * middle;
      dividers.push(clamp(saved[i]!, min, max));
    }
  }

  const stageVars: Record<string, string | number> = {
    "--_d0": 0,
    [`--_d${columns}`]: 1,
  };
  dividers.forEach((value, index) => {
    stageVars[`--_d${index + 1}`] = value;
  });

  // Floating and maximised windows stack above the tiled layer in z order.
  const ranks = new Map(
    visible
      .filter((entry) => entry.layout !== "tiled" || !slots.has(entry.id))
      .toSorted((a, b) => a.z - b.z)
      .map((entry, index) => [entry.id, index]),
  );
  const sheetTop = sheet
    ? visible
        .filter((entry) => !entry.minimised)
        .toSorted((a, b) => b.z - a.z)[0]?.id
    : undefined;
  const sheetFront =
    sheet && focusedId !== PRIMARY_WINDOW_ID
      ? (focusedId ?? sheetTop)
      : undefined;

  const link = useMemo<WorkspaceLink>(
    () => ({
      stageRef,
      drag,
      sheet,
      sheetPresentation,
      sheetLeading: (
        <Button
          variant="ghost"
          size="sm"
          icon={<IconWindows />}
          aria-label={messages.switchWindows}
          onClick={() => setSwitcherOpen(true)}
        />
      ),
    }),
    [drag, sheet, sheetPresentation],
  );

  // A phone sheet covers the shell: tell the shell so it can hide its chrome beneath
  // (glass would otherwise show the tab bar through the sheet).
  useEffect(() => {
    if (!sheetFront) return;
    document.documentElement.dataset.windowSheet = "";
    return () => {
      delete document.documentElement.dataset.windowSheet;
    };
  }, [sheetFront]);

  const primaryVars =
    columns >= 2 && reserve ? columnVars(0, columns, 0, 1) : fracVars(FULL);

  const dockElement = dock ? (
    <Dock
      arrangementMenu={!sheet && tiledIds.length > 0 ? (
        <Menu.Root>
          <Menu.Trigger render={<Button size="sm" variant="ghost" icon={<IconColumns />} aria-label={messages.arrange} />} />
          <Menu.Popup aria-label={messages.arrange}>
            <Menu.RadioGroup value={arrangement} onValueChange={(value) => {
              if (value !== "auto" && value !== "side-by-side" && value !== "stacked") return;
              if (controlledArrangement === undefined) saveTiles({ layout: value });
              onArrangementChange?.(value);
            }}>
              <Menu.RadioItem closeOnClick disabled={controlledArrangement !== undefined && !onArrangementChange} value="auto">{messages.automatic}</Menu.RadioItem>
              <Menu.RadioItem closeOnClick disabled={controlledArrangement !== undefined && !onArrangementChange} value="side-by-side">{messages.sideBySide}</Menu.RadioItem>
              <Menu.RadioItem closeOnClick disabled={controlledArrangement !== undefined && !onArrangementChange} value="stacked">{messages.stacked}</Menu.RadioItem>
            </Menu.RadioGroup>
            <Menu.Item onClick={() => {
              manager.setSplits(2, DEFAULT_SPLITS["2"]);
              manager.setSplits(3, DEFAULT_SPLITS["3"]);
            }}>{messages.resetSplits}</Menu.Item>
            {tiledIds.length > 1 && (!tileOrder || onTileOrderChange) ? (
              <Menu.Group>
                <Menu.GroupLabel>{messages.moveFirst}</Menu.GroupLabel>
                {tiledIds.map((id, index) => {
                  const entry = visible.find((item) => item.id === id)!;
                  const { title, subtitle } = describeWindow(entry.kind, entry.params, messages);
                  return <Menu.Item key={id} disabled={index === 0} onClick={() => {
                    const order = [...new Set([id, ...tiledIds, ...(tileOrder ?? tiles.order ?? [])])];
                    if (!tileOrder) saveTiles({ order });
                    onTileOrderChange?.(order);
                  }}>{title}{subtitle ? <> · {subtitle}</> : null}</Menu.Item>;
                })}
              </Menu.Group>
            ) : null}
          </Menu.Popup>
        </Menu.Root>
      ) : null}
      onOpenSwitcher={sheet ? () => setSwitcherOpen(true) : undefined}
      position={activeDockPosition}
      onPositionChange={canRepositionDock ? handleDockPositionChange : undefined}
      reserveSpace={!sheet && dockReserveSpace}
      floatingPosition={floatingDockPosition}
      onFloatingPositionChange={handleFloatingDockPositionChange}
      stageRef={stageRef}
    />
  ) : null;

  return (
    <WindowScopeProvider value={scopes}>
      <WorkspaceLinkContext.Provider value={link}>
        <div
          className={cx("fa-wm-workspace", className)}
          data-sheet={sheet ? "" : undefined}
          data-dock-position={dock ? activeDockPosition : undefined}
        >
          <div
            ref={attachStage}
            className="fa-wm-workspace-stage"
            data-ready={ready ? "" : undefined}
            data-columns={columns}
            style={stageVars as CSSProperties}
          >
            <PrimaryWindow
              label={primaryLabel}
              focused={focusedId === PRIMARY_WINDOW_ID}
              vars={primaryVars}
              hidden={Boolean(sheetFront) || primaryCovered}
              onFocus={() => manager.focus(PRIMARY_WINDOW_ID)}
            >
              {primary}
            </PrimaryWindow>

            {visible.map((entry) => {
              const slot = slots.get(entry.id);
              const { geometry, vars } = windowGeometry(
                entry,
                slot,
                columns,
                ranks.get(entry.id) ?? 0,
                sheet,
              );
              return (
                <ManagedWindow
                  key={entry.id}
                  entry={entry}
                  focused={focusedId === entry.id}
                  geometry={geometry}
                  vars={vars}
                  hidden={sheet && entry.id !== sheetFront}
                />
              );
            })}

            {dividers.map((value, index) => (
              <SplitHandle
                key={`${columns}-${index}`}
                index={index}
                columns={columns}
                value={value}
                dividers={dividers}
                manager={manager}
                stageRef={stageRef}
                minFraction={middle}
                edgeFraction={edge}
              />
            ))}

            {sheet ? null : <SnapOverlay drag={drag} />}
            {activeDockPosition === "floating" ? dockElement : null}
          </div>
          {activeDockPosition !== "floating" ? dockElement : null}
          {sheet ? (
            <WindowSwitcher
              open={switcherOpen}
              onOpenChange={setSwitcherOpen}
              primaryLabel={primaryLabel}
            />
          ) : null}
        </div>
      </WorkspaceLinkContext.Provider>
    </WindowScopeProvider>
  );
}

function windowGeometry(
  entry: WindowEntry,
  slot: { column: number; row: number; rows: number } | undefined,
  columns: number,
  rank: number,
  sheet: boolean,
): {
  geometry: "free" | "frac" | "sheet";
  vars: Record<string, string | number>;
} {
  if (sheet) return { geometry: "sheet", vars: { "--_z": 10 + rank } };
  if (entry.layout === "tiled" && slot) {
    return {
      geometry: "frac",
      vars: {
        ...columnVars(slot.column, columns, slot.row, slot.rows),
        "--_z": 1,
      },
    };
  }
  const z = { "--_z": 10 + rank };
  if (entry.layout === "maximised" || entry.layout === "tiled")
    return { geometry: "frac", vars: { ...fracVars(FULL), ...z } };
  if (entry.snap)
    return {
      geometry: "frac",
      vars: { ...fracVars(SNAP_ZONES[entry.snap]), ...z },
    };
  return {
    geometry: "free",
    vars: {
      "--_x": entry.rect.x,
      "--_y": entry.rect.y,
      "--_w": entry.rect.w,
      "--_h": entry.rect.h,
      ...z,
    },
  };
}

/* ── Primary window ──────────────────────────────────────────────────────── */

function PrimaryWindow({
  label,
  focused,
  vars,
  hidden,
  onFocus,
  children,
}: {
  label: string;
  focused: boolean;
  vars: Record<string, string | number>;
  /** Keeps the item out of the visible layout. */
  hidden: boolean;
  /** Called on any pointer press or focus inside the primary view (capture phase), so the manager can focus it. */
  onFocus: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const wasFocused = useRef(focused);
  useEffect(() => {
    const frame = ref.current;
    if (
      focused &&
      !wasFocused.current &&
      frame &&
      !frame.contains(document.activeElement)
    )
      frame.focus({ preventScroll: true });
    wasFocused.current = focused;
  }, [focused]);
  return (
    <WindowFrame.Root
      ref={ref}
      className="fa-wm-window"
      material="none"
      focused={focused}
      state="primary"
      tabIndex={-1}
      aria-label={label}
      data-primary=""
      data-geometry="frac"
      data-hidden={hidden ? "" : undefined}
      inert={hidden}
      style={{ ...vars, "--_z": 1 } as CSSProperties}
      onPointerDownCapture={onFocus}
      onFocusCapture={onFocus}
    >
      <div className="fa-window-view">{children}</div>
    </WindowFrame.Root>
  );
}

/* ── Split handles ───────────────────────────────────────────────────────── */

function SplitHandle({
  index,
  columns,
  value,
  dividers,
  manager,
  stageRef,
  minFraction,
  edgeFraction,
}: {
  /** Index of the current item. */
  index: number;
  /** Typed column definitions, including rendering, sorting, priorities and filters. */
  columns: number;
  value: number;
  dividers: readonly number[];
  /** Window manager that owns descriptors, focus, layout and persistence. */
  manager: WindowManager;
  stageRef: RefObject<HTMLDivElement | null>;
  minFraction: number;
  edgeFraction: number;
}) {
  const messages = useMessages(windowsMessages)

  const [active, setActive] = useState(false);
  const name = `--_d${index + 1}`;
  const bounds = () => {
    const min = index === 0 ? edgeFraction : dividers[index - 1]! + minFraction;
    const max = index === dividers.length - 1 ? 1 - edgeFraction : dividers[index + 1]! - minFraction;
    return { min, max };
  };
  const commit = (fraction: number) => {
    const next = [...dividers];
    next[index] = fraction;
    manager.setSplits(columns as 2 | 3, next);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (event.button !== 0 || !stage) return;
    event.preventDefault();
    const box = stage.getBoundingClientRect();
    const { min, max } = bounds();
    let fraction = value;
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    setActive(true);
    stage.dataset.splitting = "";
    const move = (moveEvent: PointerEvent) => {
      fraction = clamp((moveEvent.clientX - box.left) / box.width, min, max);
      stage.style.setProperty(name, String(fraction));
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      delete stage.dataset.splitting;
      setActive(false);
      flushSync(() => commit(fraction));
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    const { min, max } = bounds();
    const key = readingKey(event.key, event.currentTarget);
    const delta =
      key === "ArrowLeft" ? -step : key === "ArrowRight" ? step : 0;
    if (event.key === "Home") commit(min);
    else if (event.key === "End") commit(max);
    else if (delta) commit(clamp(value + delta, min, max));
    else return;
    event.preventDefault();
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={messages.resizeColumn(index + 1)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      className="fa-wm-split-handle"
      data-active={active ? "" : undefined}
      style={{ "--_d": `var(${name})` } as CSSProperties}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onDoubleClick={() => {
        const reset = columns === 2 ? [0.5] : [0.4, 0.7];
        manager.setSplits(columns as 2 | 3, reset);
      }}
    >
      <span className="fa-wm-split-grip" aria-hidden />
    </div>
  );
}

/* ── Snapping ────────────────────────────────────────────────────────────── */

function useDrag(drag: DragStore) {
  return useSyncExternalStore(drag.subscribe, drag.get, drag.get);
}

/** The snap bar (layouts to drop onto) and the live preview of where the window will land. */
function SnapOverlay({ drag }: { drag: DragStore }) {
  const messages = useMessages(windowsMessages)

  const { id, target, layout } = useDrag(drag);
  const previewRef = useRef<HTMLDivElement>(null);
  // The preview moves between zones with transform only (measured, then inverted).
  useFlip(previewRef, `${id ?? ""}|${target ?? ""}`);
  if (!id) return null;
  const preview: FracRect | null =
    target === "maximise"
      ? FULL
      : target === "tile"
        ? TILE_PREVIEW
        : target
          ? SNAP_ZONES[target]
          : null;
  return (
    <>
      <div
        ref={previewRef}
        className="fa-wm-snap-preview"
        data-geometry="frac"
        data-visible={preview ? "" : undefined}
        style={(preview ? fracVars(preview) : fracVars(FULL)) as CSSProperties}
        aria-hidden
      />
      <div className="glass-overlay fa-wm-snap-bar">
        <div className="fa-wm-snap-choices" aria-hidden>
          <div className="fa-wm-snap-layout">
            <span
              className="fa-wm-snap-zone"
              data-page=""
              style={fracVars({ x: 0, y: 0, w: 0.5, h: 1 }) as CSSProperties}
            />
            <span
              className="fa-wm-snap-zone"
              data-snap-zone="tile"
              data-snap-layout={-1}
              data-active={target === "tile" ? "" : undefined}
              style={fracVars(TILE_PREVIEW) as CSSProperties}
            />
          </div>
          {SNAP_LAYOUTS.map((group, groupIndex) => (
            <div key={group.label} className="fa-wm-snap-layout">
              {group.zones.map((zone) => (
                <span
                  key={zone}
                  className="fa-wm-snap-zone"
                  data-snap-zone={zone}
                  data-snap-layout={groupIndex}
                  data-active={
                    target === zone &&
                    (layout === null || layout === groupIndex)
                      ? ""
                      : undefined
                  }
                  style={fracVars(SNAP_ZONES[zone]) as CSSProperties}
                />
              ))}
            </div>
          ))}
        </div>
        <span className="fa-wm-snap-label" role="status" aria-live="polite">
          {target === "tile"
            ? messages.tileBesideThePage
            : target === "maximise"
              ? messages.maximiseWindow
              : target
                ? messages[{"left-half": "snapLeftHalf", "right-half": "snapRightHalf", "left-third": "snapLeftThird", "centre-third": "snapCentreThird", "right-third": "snapRightThird", "left-two-thirds": "snapLeftTwoThirds", "right-two-thirds": "snapRightTwoThirds", "top-left": "snapTopLeftQuarter", "top-right": "snapTopRightQuarter", "bottom-left": "snapBottomLeftQuarter", "bottom-right": "snapBottomRightQuarter"}[target] as keyof typeof messages] as string
                : messages.dragToALayoutToSnapTheWindow}
        </span>
      </div>
    </>
  );
}

/* ── Keyboard ────────────────────────────────────────────────────────────── */

const RIGHT_ZONES = new Set([
  "right-half",
  "right-third",
  "right-two-thirds",
  "top-right",
  "bottom-right",
]);
const LEFT_ZONES = new Set([
  "left-half",
  "left-third",
  "left-two-thirds",
  "top-left",
  "bottom-left",
]);

function snapFocused(
  manager: WindowManager,
  entry: WindowEntry,
  side: "left" | "right",
) {
  if (side === "left") {
    if (entry.snap && RIGHT_ZONES.has(entry.snap)) manager.float(entry.id);
    else manager.snap(entry.id, "left-half");
  } else {
    if (entry.snap && LEFT_ZONES.has(entry.snap)) manager.float(entry.id);
    else manager.snap(entry.id, "right-half");
  }
}

function restoreOrMinimiseFocused(manager: WindowManager, entry: WindowEntry) {
  if (entry.layout === "maximised") manager.unmaximise(entry.id);
  else if (entry.layout === "floating" && entry.snap) manager.float(entry.id);
  else manager.minimise(entry.id);
}

/**
 * Ctrl+Alt+arrows move the focused window (R11.5):
 *   ←/→  snap to the left/right half; from the opposite side, release to free floating
 *   ↑    maximise
 *   ↓    restore a maximised window, release a snapped one, otherwise minimise
 * Surfaces that own the keyboard (remote desktop, terminal) opt out with
 * data-keyboard-capture. Inside a KeymapProvider these register as commands so they
 * follow user rebindings and appear in shortcut help; outside, the window listener
 * respects `defaultPrevented` and `keymapClaims`.
 */
function useWindowShortcuts(
  manager: WindowManager,
  shortcuts: boolean | Partial<WorkspaceShortcutIds>,
) {
  const keymap = useContext(KeymapContext);
  const messages = useMessages(windowsMessages);
  const enabled = shortcuts !== false;
  const ids = typeof shortcuts === "object" ? shortcuts : undefined;
  const snapLeftId = ids?.snapLeft ?? WORKSPACE_SHORTCUT_IDS.snapLeft;
  const snapRightId = ids?.snapRight ?? WORKSPACE_SHORTCUT_IDS.snapRight;
  const maximiseId = ids?.maximise ?? WORKSPACE_SHORTCUT_IDS.maximise;
  const restoreId =
    ids?.restoreOrMinimise ?? WORKSPACE_SHORTCUT_IDS.restoreOrMinimise;
  const tileId = ids?.tile ?? WORKSPACE_SHORTCUT_IDS.tile;
  const nextWindowId = ids?.nextWindow ?? WORKSPACE_SHORTCUT_IDS.nextWindow;
  const previousWindowId =
    ids?.previousWindow ?? WORKSPACE_SHORTCUT_IDS.previousWindow;

  useEffect(() => {
    if (!enabled || !keymap) return;
    const focused = () => {
      const id = manager.getState().focusedId;
      const entry = id ? manager.get(id) : undefined;
      return entry && !entry.poppedOut ? entry : undefined;
    };
    const canRun = () => Boolean(focused());
    const hasVisibleWindows = () =>
      manager.getState().windows.some((entry) => !entry.minimised && !entry.poppedOut);
    const sideFor = (fallback: "left" | "right", event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return fallback;
      const target =
        event.target instanceof Element ? event.target : document.documentElement;
      return readingKey(event.key, target) === "ArrowLeft" ? "left" : "right";
    };
    const commands: ShortcutCommand[] = [
      {
        id: snapLeftId,
        label: messages.snapLeftHalf,
        group: messages.windows,
        keys: "ctrl+alt+arrowleft",
        textEntry: "inputs",
        when: canRun,
        run: (event) => {
          const entry = focused();
          if (entry) snapFocused(manager, entry, sideFor("left", event));
        },
      },
      {
        id: snapRightId,
        label: messages.snapRightHalf,
        group: messages.windows,
        keys: "ctrl+alt+arrowright",
        textEntry: "inputs",
        when: canRun,
        run: (event) => {
          const entry = focused();
          if (entry) snapFocused(manager, entry, sideFor("right", event));
        },
      },
      {
        id: maximiseId,
        label: messages.maximiseWindow,
        group: messages.windows,
        keys: "ctrl+alt+arrowup",
        textEntry: "inputs",
        when: canRun,
        run: () => {
          const entry = focused();
          if (entry) manager.maximise(entry.id);
        },
      },
      {
        id: restoreId,
        label: messages.restore,
        group: messages.windows,
        keys: "ctrl+alt+arrowdown",
        textEntry: "inputs",
        when: canRun,
        run: () => {
          const entry = focused();
          if (entry) restoreOrMinimiseFocused(manager, entry);
        },
      },
      {
        id: tileId,
        label: messages.tileBesideThePage,
        group: messages.windows,
        keys: "ctrl+alt+t",
        textEntry: "inputs",
        when: canRun,
        run: () => {
          const entry = focused();
          if (!entry) return;
          if (entry.layout === "tiled") manager.float(entry.id);
          else manager.tile(entry.id);
        },
      },
      {
        id: nextWindowId,
        label: messages.nextWindow,
        group: messages.windows,
        keys: "ctrl+alt+]",
        textEntry: "inputs",
        when: hasVisibleWindows,
        run: () => manager.cycleFocus(1),
      },
      {
        id: previousWindowId,
        label: messages.previousWindow,
        group: messages.windows,
        keys: "ctrl+alt+[",
        textEntry: "inputs",
        when: hasVisibleWindows,
        run: () => manager.cycleFocus(-1),
      },
    ];
    return keymap.register(commands);
  }, [
    enabled,
    keymap,
    manager,
    snapLeftId,
    snapRightId,
    maximiseId,
    restoreId,
    tileId,
    nextWindowId,
    previousWindowId,
    messages.windows,
    messages.snapLeftHalf,
    messages.snapRightHalf,
    messages.maximiseWindow,
    messages.restore,
    messages.tileBesideThePage,
    messages.nextWindow,
    messages.previousWindow,
  ]);

  useEffect(() => {
    if (!enabled || keymap) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || keymapClaims(event)) return;
      if (!event.ctrlKey || !event.altKey || event.metaKey || event.shiftKey)
        return;
      if (
        (event.target as Element | null)?.closest?.("[data-keyboard-capture]")
      )
        return;
      const lower = event.key.toLowerCase();
      if (lower === "]" || lower === "[") {
        const hasVisible = manager
          .getState()
          .windows.some((entry) => !entry.minimised && !entry.poppedOut);
        if (!hasVisible) return;
        event.preventDefault();
        manager.cycleFocus(lower === "]" ? 1 : -1);
        return;
      }
      if (
        lower !== "t" &&
        !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
      )
        return;
      const id = manager.getState().focusedId;
      const entry = id ? manager.get(id) : undefined;
      if (!entry || entry.poppedOut) return;
      event.preventDefault();
      if (lower === "t") {
        if (entry.layout === "tiled") manager.float(entry.id);
        else manager.tile(entry.id);
        return;
      }
      const target =
        event.target instanceof Element ? event.target : document.documentElement;
      switch (readingKey(event.key, target)) {
        case "ArrowUp":
          manager.maximise(entry.id);
          break;
        case "ArrowDown":
          restoreOrMinimiseFocused(manager, entry);
          break;
        case "ArrowLeft":
          snapFocused(manager, entry, "left");
          break;
        case "ArrowRight":
          snapFocused(manager, entry, "right");
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, keymap, manager]);
}
