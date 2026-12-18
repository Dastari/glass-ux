import { useMessages } from "../lib/i18n/index.js";
import { windowsMessages, getWindowsMessages } from "./messages.js";
import { Badge } from "../ui/badge/index.js";
/**
 * The dock (R14.4): open windows with a live status dot. It appears when windows exist,
 * or always when `reserveSpace` is set. It can dock to any workspace edge (`bottom`,
 * `top`, `left`, `right`) or float over the stage with a drag handle. Click restores or
 * focuses (and minimises the focused window), middle-click closes, right-click opens the
 * window or dock menu. On phones the same list opens as a switcher sheet.
 *
 * Entries are icons: the window kind's icon with its live status dot. Every entry has a
 * tooltip (R20.5) and an accessible name that says kind, subject and organisation
 * ("Terminal · NST-C106 · Northstar Studio"), so two windows of one kind for
 * different subjects are told apart. With scopes (Workspace `scopes`), windows are grouped by
 * organisation behind each group's avatar, in the order the groups first appeared, so a
 * client's windows stay together whichever organisation you are in.
 */
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { IconClose, IconGrip, IconWindows } from "../icons/generated/icons.js";
import { readingKey } from "../lib/direction.js";
import { observeElementSize } from "../lib/resize-observer.js";
import { StatusDot } from "../ui/badge/index.js";
import { Button } from "../ui/button/index.js";
import { ContextMenu } from "../ui/context-menu/index.js";
import { ListRow } from "../ui/list-row/index.js";
import { Menu } from "../ui/menu/index.js";
import { Sheet } from "../ui/sheet/index.js";
import { Tooltip } from "../ui/tooltip/index.js";
import { DRAG_THRESHOLD } from "./drag.js";
import { clamp, dockEdgeTarget, type DockEdge } from "./geometry.js";
import {
  useFocusedWindowId,
  useWindowIndicator,
  useWindowManager,
  useWindows,
} from "./react.js";
import { describeWindow, getWindowKind } from "./registry.js";
import {
  describeScope,
  useWindowScopes,
  type WindowScopeInfo,
} from "./scope.js";
import type { WindowManager } from "./store.js";
import {
  PRIMARY_WINDOW_ID,
  WINDOW_TONE_STATUS,
  isDockPosition,
  type DockCoordinates,
  type DockPosition,
  type WindowEntry,
} from "./types.js";

/** Distance in CSS pixels from a stage edge at which a dragged dock snaps to that edge. */
const DOCK_EDGE_SNAP = 32;
/** Minimum inset in CSS pixels between a floating dock and the stage edges. */
const DOCK_INSET = 12;
/** Keyboard nudge step (and fine Shift step) in CSS pixels for the floating dock handle. */
const DOCK_KEY_STEP = 16;
const DOCK_FINE_KEY_STEP = 2;

type TooltipSide = "top" | "bottom" | "left" | "right";

function tooltipSideFor(position: DockPosition): TooltipSide {
  switch (position) {
    case "top":
      return "bottom";
    case "left":
      return "right";
    case "right":
      return "left";
    default:
      return "top";
  }
}

function activate(
  manager: WindowManager,
  entry: WindowEntry,
  focused: boolean,
) {
  if (entry.poppedOut) manager.focusPopout(entry.id);
  else if (entry.minimised) manager.restore(entry.id);
  else if (focused) manager.minimise(entry.id);
  else manager.focus(entry.id);
}

function stateText(entry: WindowEntry, messages = getWindowsMessages()) {
  if (entry.poppedOut) return messages.inItsOwnWindow;
  if (entry.minimised) return messages.minimised;
  return undefined;
}

export interface WindowGroup {
  /** The scope id, or null for windows without one. */
  scope: string | null;
  info: WindowScopeInfo | null;
  windows: WindowEntry[];
}

/** Windows by scope, groups in order of first appearance, windows in dock order. */
export function groupWindowsByScope(
  windows: readonly WindowEntry[],
  describe: (scope: string | null) => WindowScopeInfo | null,
): WindowGroup[] {
  const groups = new Map<string, WindowGroup>();
  for (const entry of windows) {
    const key = entry.scope ?? "";
    let group = groups.get(key);
    if (!group)
      groups.set(
        key,
        (group = {
          scope: entry.scope,
          info: describe(entry.scope),
          windows: [],
        }),
      );
    group.windows.push(entry);
  }
  return [...groups.values()];
}

function DockPositionRadioItems({
  position,
  onSelect,
  messages,
}: {
  position: DockPosition;
  onSelect: (next: DockPosition) => void;
  messages: typeof windowsMessages.defaults;
}) {
  return (
    <Menu.RadioGroup
      value={position}
      onValueChange={(value) => {
        if (isDockPosition(value)) onSelect(value);
      }}
    >
      <Menu.RadioItem value="bottom">{messages.dockBottom}</Menu.RadioItem>
      <Menu.RadioItem value="top">{messages.dockTop}</Menu.RadioItem>
      <Menu.RadioItem value="left">{messages.dockLeft}</Menu.RadioItem>
      <Menu.RadioItem value="right">{messages.dockRight}</Menu.RadioItem>
      <Menu.RadioItem value="floating">{messages.dockFloating}</Menu.RadioItem>
    </Menu.RadioGroup>
  );
}

function DockItem({
  entry,
  focused,
  scope,
  position,
  onPositionChange,
}: {
  entry: WindowEntry;
  focused: boolean;
  /** Tenant, organisation or entity scope supplied by the application. */
  scope: WindowScopeInfo | null;
  position: DockPosition;
  onPositionChange?: (position: DockPosition) => void;
}) {
  const messages = useMessages(windowsMessages);
  const manager = useWindowManager();
  const indicator = useWindowIndicator(entry.id);
  const {
    title,
    subtitle,
    icon: Icon,
  } = describeWindow(entry.kind, entry.params, messages);
  const detail = [
    subtitle,
    scope?.label !== subtitle ? scope?.label : undefined,
    indicator?.label,
    stateText(entry, messages),
  ]
    .filter(Boolean)
    .join(" · ");
  const active = focused && !entry.minimised && !entry.poppedOut;
  const side = tooltipSideFor(position);
  const button = (
    <button
      type="button"
      className="fa-pressable fa-lit fa-wm-dock-item"
      data-window-id={entry.id}
      data-active={active ? "" : undefined}
      data-minimised={entry.minimised ? "" : undefined}
      data-popped-out={entry.poppedOut ? "" : undefined}
      aria-current={active ? "true" : undefined}
      aria-label={detail ? `${title}, ${detail}` : title}
      onClick={() => activate(manager, entry, focused)}
      onMouseDown={(event: MouseEvent) => {
        if (event.button === 1) event.preventDefault();
      }}
      onAuxClick={(event: MouseEvent) => {
        if (event.button !== 1) return;
        event.preventDefault();
        void manager.close(entry.id);
      }}
    >
      <span className="fa-wm-dock-icon" aria-hidden>
        {Icon ? <Icon /> : null}
        {indicator ? (
          <StatusDot status={WINDOW_TONE_STATUS[indicator.tone]} overlay />
        ) : null}
      </span>
    </button>
  );
  const wrap = getWindowKind(entry.kind)?.renderDockItem;
  if (wrap) {
    const item = (
      <Tooltip content={detail ? `${title} · ${detail}` : title} side={side}>
        {button}
      </Tooltip>
    );
    return (
      <li className="fa-wm-dock-entry">
        {/* A plain element, so a context menu around the item has something to attach to. */}
        {wrap(<span className="fa-wm-dock-host">{item}</span>, entry.params)}
      </li>
    );
  }
  const tiled = entry.layout === "tiled";
  const maximised = entry.layout === "maximised";
  return (
    <li className="fa-wm-dock-entry">
      <ContextMenu.Root>
        <Tooltip content={detail ? `${title} · ${detail}` : title} side={side}>
          <ContextMenu.Trigger render={button} />
        </Tooltip>
        <ContextMenu.Popup aria-label={messages.windowMenuFor(title)}>
          {entry.poppedOut ? (
            <ContextMenu.Item onClick={() => manager.returnToWorkspace(entry.id)}>
              {messages.returnToWorkspace}
            </ContextMenu.Item>
          ) : (
            <>
              <ContextMenu.Item
                onClick={() =>
                  entry.minimised
                    ? manager.restore(entry.id)
                    : manager.focus(entry.id)
                }
              >
                {entry.minimised ? messages.restore : messages.focus}
              </ContextMenu.Item>
              <ContextMenu.Item
                onClick={() =>
                  tiled ? manager.float(entry.id) : manager.tile(entry.id)
                }
              >
                {tiled ? messages.floatWindow : messages.tileBesideThePage}
              </ContextMenu.Item>
              <ContextMenu.Item onClick={() => manager.toggleMaximise(entry.id)}>
                {maximised ? messages.restore : messages.maximise}
              </ContextMenu.Item>
              {!entry.minimised ? (
                <ContextMenu.Item onClick={() => manager.minimise(entry.id)}>
                  {messages.minimise}
                </ContextMenu.Item>
              ) : null}
              {manager.canPopOut(entry.id) ? (
                <ContextMenu.Item onClick={() => manager.popOut(entry.id)}>
                  {messages.popOut}
                </ContextMenu.Item>
              ) : null}
            </>
          )}
          {onPositionChange ? (
            <>
              <ContextMenu.Separator />
              <ContextMenu.Submenu label={messages.dockPosition}>
                <DockPositionRadioItems
                  position={position}
                  onSelect={onPositionChange}
                  messages={messages}
                />
              </ContextMenu.Submenu>
            </>
          ) : null}
          <ContextMenu.Separator />
          <ContextMenu.Item onClick={() => void manager.close(entry.id)}>
            {messages.closeAction}
          </ContextMenu.Item>
        </ContextMenu.Popup>
      </ContextMenu.Root>
    </li>
  );
}

export interface DockProps {
  /** Workspace's layout menu, separate from the dock position handle. */
  arrangementMenu?: React.ReactNode;
  /** Called when the person presses the "All windows" button; open the `WindowSwitcher` here. The button is shown only when this is supplied. */
  onOpenSwitcher?: () => void;
  /** Where the dock sits: attached to a workspace edge or floating freely over the stage (default `"bottom"`). */
  position?: DockPosition;
  /** Called when the person drags the dock to an edge or chooses a new position from the dock menu. */
  onPositionChange?: (position: DockPosition) => void;
  /** Keep the dock rendered and its space reserved even when no windows are open (default `false`). */
  reserveSpace?: boolean;
  /** Position of the floating dock inside the workspace stage (CSS pixels from the stage's top-left). */
  floatingPosition?: DockCoordinates | null;
  /** Called when the person moves the floating dock with the move handle. */
  onFloatingPositionChange?: (position: DockCoordinates) => void;
  /** The workspace stage element that bounds the floating dock and edge-docking drop zones. */
  stageRef?: RefObject<HTMLDivElement | null>;
  /**
   * Show the dock's move handle. Defaults to `true` when `position` is `"floating"` or when
   * `onPositionChange` is provided, and `false` otherwise.
   */
  showMoveHandle?: boolean;
}

/**
 * The strip of open windows, grouped by scope when a `WindowScopeProvider` is present.
 * Supports docking on the bottom, top, left or right edge, or floating over the workspace
 * with a draggable move handle. Clicking an item focuses, restores or minimises its window;
 * a middle click closes it; right-clicking opens window and dock actions. Renders nothing
 * while no windows are open unless `reserveSpace` is true.
 */
export function Dock({
  arrangementMenu,
  onOpenSwitcher,
  position = "bottom",
  onPositionChange,
  reserveSpace = false,
  floatingPosition,
  onFloatingPositionChange,
  stageRef,
  showMoveHandle,
}: DockProps) {
  const messages = useMessages(windowsMessages);

  const windows = useWindows();
  const focusedId = useFocusedWindowId();
  const scopes = useWindowScopes();
  const navRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const draggingRef = useRef(false);
  const suppressClickRef = useRef(false);

  const floating = position === "floating";
  const vertical = position === "left" || position === "right";
  const empty = windows.length === 0;
  const hasMoveHandle = showMoveHandle ?? (floating || Boolean(onPositionChange));
  const side = tooltipSideFor(position);

  // Measure the floating dock so CSS clamping keeps it inside the stage when the viewport resizes.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || !floating) return;
    const sync = () => {
      const box = nav.getBoundingClientRect();
      nav.style.setProperty("--_dw", `${Math.ceil(box.width)}px`);
      nav.style.setProperty("--_dh", `${Math.ceil(box.height)}px`);
    };
    sync();
    return observeElementSize(nav, sync);
  }, [floating, windows.length, hasMoveHandle]);

  if (empty && !reserveSpace) return null;

  const groups = groupWindowsByScope(windows, (scope) =>
    scopes ? describeScope(scopes, scope) : null,
  );

  const onHandlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    const nav = navRef.current;
    const stage = stageRef?.current ?? nav?.closest<HTMLElement>(".fa-wm-workspace-stage") ?? null;
    if (!nav || !stage) return;
    if (!floating && !onPositionChange) return;

    const handle = event.currentTarget;
    const pointerId = event.pointerId;
    const startX = event.clientX;
    const startY = event.clientY;
    const stageBox = stage.getBoundingClientRect();
    const dockBox = nav.getBoundingClientRect();
    const startLeft = dockBox.left - stageBox.left;
    const startTop = dockBox.top - stageBox.top;

    let started = false;
    let pointerX = startX;
    let pointerY = startY;
    let nextX = startLeft;
    let nextY = startTop;
    let edgeTarget: DockEdge | null = null;
    let frame = 0;

    const applyFrame = () => {
      frame = 0;
      const dx = pointerX - startX;
      const dy = pointerY - startY;
      if (floating) {
        const maxX = Math.max(DOCK_INSET, stageBox.width - dockBox.width - DOCK_INSET);
        const maxY = Math.max(DOCK_INSET, stageBox.height - dockBox.height - DOCK_INSET);
        nextX = clamp(startLeft + dx, DOCK_INSET, maxX);
        nextY = clamp(startTop + dy, DOCK_INSET, maxY);
        nav.style.translate = `${nextX - startLeft}px ${nextY - startTop}px`;
      } else {
        nav.style.translate = `${dx}px ${dy}px`;
        const maxX = Math.max(DOCK_INSET, stageBox.width - dockBox.width - DOCK_INSET);
        const maxY = Math.max(DOCK_INSET, stageBox.height - dockBox.height - DOCK_INSET);
        nextX = clamp(startLeft + dx, DOCK_INSET, maxX);
        nextY = clamp(startTop + dy, DOCK_INSET, maxY);
      }
      if (onPositionChange) {
        edgeTarget = dockEdgeTarget(
          pointerX - stageBox.left,
          pointerY - stageBox.top,
          stageBox.width,
          stageBox.height,
          DOCK_EDGE_SNAP,
        );
        if (edgeTarget) stage.dataset.dockSnap = edgeTarget;
        else delete stage.dataset.dockSnap;
      }
    };

    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      pointerX = moveEvent.clientX;
      pointerY = moveEvent.clientY;
      if (!started) {
        if (Math.hypot(pointerX - startX, pointerY - startY) < DRAG_THRESHOLD) return;
        started = true;
        draggingRef.current = true;
        suppressClickRef.current = true;
        setMenuOpen(false);
        nav.dataset.dragging = "";
        nav.dataset.moving = "";
        document.documentElement.dataset.windowDragging = "";
      }
      if (!frame) frame = requestAnimationFrame(applyFrame);
    };

    const onEnd = (endEvent: PointerEvent) => {
      if (endEvent.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
      try {
        handle.releasePointerCapture(pointerId);
      } catch {
        // Synthetic pointers in tests may not hold capture.
      }
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      const cancelled = endEvent.type === "pointercancel";
      if (started && !cancelled) {
        pointerX = endEvent.clientX;
        pointerY = endEvent.clientY;
        applyFrame();
      }
      nav.style.translate = "";
      draggingRef.current = false;
      delete nav.dataset.dragging;
      delete nav.dataset.moving;
      delete stage.dataset.dockSnap;
      delete document.documentElement.dataset.windowDragging;

      if (!started || cancelled) return;

      if (edgeTarget && onPositionChange) {
        if (edgeTarget !== position) onPositionChange(edgeTarget);
      } else {
        onFloatingPositionChange?.({ x: Math.round(nextX), y: Math.round(nextY) });
        if (!floating && onPositionChange) onPositionChange("floating");
      }
    };

    try {
      handle.setPointerCapture(pointerId);
    } catch {
      // Synthetic pointers in tests may not be capturable.
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
  };

  const onHandleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!floating) return;
    const nav = navRef.current;
    const stage = stageRef?.current ?? nav?.closest<HTMLElement>(".fa-wm-workspace-stage") ?? null;
    if (!nav || !stage) return;
    const key = readingKey(event.key, nav);
    const step = event.shiftKey ? DOCK_FINE_KEY_STEP : DOCK_KEY_STEP;
    const delta: [number, number] | null =
      key === "ArrowLeft"
        ? [-step, 0]
        : key === "ArrowRight"
          ? [step, 0]
          : key === "ArrowUp"
            ? [0, -step]
            : key === "ArrowDown"
              ? [0, step]
              : null;
    if (!delta) return;
    event.preventDefault();
    const stageBox = stage.getBoundingClientRect();
    const dockBox = nav.getBoundingClientRect();
    const currentX = floatingPosition ? floatingPosition.x : dockBox.left - stageBox.left;
    const currentY = floatingPosition ? floatingPosition.y : dockBox.top - stageBox.top;
    const maxX = Math.max(DOCK_INSET, stageBox.width - dockBox.width - DOCK_INSET);
    const maxY = Math.max(DOCK_INSET, stageBox.height - dockBox.height - DOCK_INSET);
    onFloatingPositionChange?.({
      x: Math.round(clamp(currentX + delta[0], DOCK_INSET, maxX)),
      y: Math.round(clamp(currentY + delta[1], DOCK_INSET, maxY)),
    });
  };

  const floatingStyle: CSSProperties | undefined =
    floating && floatingPosition
      ? ({
          "--_dx": floatingPosition.x,
          "--_dy": floatingPosition.y,
        } as CSSProperties)
      : undefined;

  const handleButton = (
    <button
      type="button"
      className="fa-pressable fa-wm-dock-handle"
      aria-label={messages.moveDock}
      onPointerDown={onHandlePointerDown}
      onKeyDown={onHandleKeyDown}
      onClick={(event) => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <IconGrip aria-hidden />
    </button>
  );

  const moveHandle = hasMoveHandle ? (
    onPositionChange ? (
      <Menu.Root
        open={menuOpen}
        onOpenChange={(next) => {
          if (next && (draggingRef.current || suppressClickRef.current)) {
            suppressClickRef.current = false;
            return;
          }
          setMenuOpen(next);
        }}
      >
        <Tooltip content={messages.moveDock} side={side}>
          <Menu.Trigger render={handleButton} />
        </Tooltip>
        <Menu.Popup aria-label={messages.dockPosition}>
          <Menu.Group>
            <Menu.GroupLabel>{messages.dockPosition}</Menu.GroupLabel>
            <DockPositionRadioItems
              position={position}
              onSelect={(next) => {
                onPositionChange(next);
                setMenuOpen(false);
              }}
              messages={messages}
            />
          </Menu.Group>
        </Menu.Popup>
      </Menu.Root>
    ) : (
      <Tooltip content={messages.moveDock} side={side}>
        {handleButton}
      </Tooltip>
    )
  ) : null;

  const nav = (
    <nav
      ref={navRef}
      className="glass-chrome fa-wm-dock"
      aria-label={messages.openWindows}
      aria-description={empty ? messages.noOpenWindows : undefined}
      data-position={position}
      data-orientation={vertical ? "vertical" : "horizontal"}
      data-placed={floating && floatingPosition ? "" : undefined}
      data-empty={empty ? "" : undefined}
      data-scroll-x={!vertical ? "" : undefined}
      data-scroll-y={vertical ? "" : undefined}
      data-grouped={scopes ? "" : undefined}
      style={floatingStyle}
    >
      {moveHandle}
      {arrangementMenu}
      {empty ? null : (
        <ul className="fa-wm-dock-list">
          {groups.map((group) => (
            <li
              key={group.scope ?? ""}
              className="fa-wm-dock-group"
              data-scope={group.scope ?? undefined}
              data-current={
                scopes && group.scope === scopes.current ? "" : undefined
              }
            >
              {group.info?.icon || group.info?.avatar ? (
                <Tooltip content={group.info.label} side={side}>
                  <span className="fa-wm-dock-scope">
                    {group.info.icon ?? group.info.avatar}
                  </span>
                </Tooltip>
              ) : null}
              <ul
                className="fa-wm-dock-group-list"
                aria-label={group.info?.label ?? messages.windows}
              >
                {group.windows.map((entry) => (
                  <DockItem
                    key={entry.id}
                    entry={entry}
                    focused={focusedId === entry.id}
                    scope={group.info}
                    position={position}
                    onPositionChange={onPositionChange}
                  />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {onOpenSwitcher && !empty ? (
        <Button
          className="fa-wm-dock-switcher"
          variant="ghost"
          size="sm"
          icon={<IconWindows />}
          aria-label={messages.allWindows}
          onClick={onOpenSwitcher}
        />
      ) : null}
    </nav>
  );

  if (!onPositionChange) return nav;

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger render={nav} />
      <ContextMenu.Popup aria-label={messages.dockPosition}>
        <ContextMenu.Group>
          <ContextMenu.GroupLabel>{messages.dockPosition}</ContextMenu.GroupLabel>
          <DockPositionRadioItems
            position={position}
            onSelect={onPositionChange}
            messages={messages}
          />
        </ContextMenu.Group>
      </ContextMenu.Popup>
    </ContextMenu.Root>
  );
}

/** Phones: every open window in a bottom sheet, plus the routed view. */
export function WindowSwitcher({
  open,
  onOpenChange,
  primaryLabel: primaryLabelProp,
}: {
  open: boolean;
  /** Called with the next open state when the sheet is dismissed (swipe, Esc, scrim) and with false after the person chooses a window. Pair with `open`. */
  onOpenChange: (open: boolean) => void;
  /** Visible label for the primary action. */
  primaryLabel?: string;
}) {
  const messages = useMessages(windowsMessages);
  const primaryLabel = primaryLabelProp ?? messages.currentPage;

  const manager = useWindowManager();
  const windows = useWindows();
  const focusedId = useFocusedWindowId();
  const scopes = useWindowScopes();
  const groups = groupWindowsByScope(windows, (scope) =>
    scopes ? describeScope(scopes, scope) : null,
  );
  const choose = (id: string) => {
    const entry = manager.get(id);
    if (id === PRIMARY_WINDOW_ID) manager.focus(id);
    else if (entry) activate(manager, entry, false);
    onOpenChange(false);
  };
  return (
    <Sheet.Root
      side="bottom"
      open={open}
      onOpenChange={(next) => onOpenChange(next)}
    >
      <Sheet.Popup size="sm">
        <Sheet.Header title={messages.windows} />
        <Sheet.Body>
          <ul className="fa-wm-switcher-list">
            <li className="fa-wm-switcher-row">
              <ListRow
                title={primaryLabel}
                className="fa-wm-switcher-item"
                selected={focusedId === PRIMARY_WINDOW_ID}
                onClick={() => choose(PRIMARY_WINDOW_ID)}
              />
            </li>
            {groups.map((group) => (
              <li key={group.scope ?? ""} className="fa-wm-switcher-group">
                {group.info ? (
                  <span className="fa-popup-group-label fa-wm-switcher-group-label">
                    {group.info.icon || group.info.avatar ? (
                      <span aria-hidden>
                        {group.info.icon ?? group.info.avatar}
                      </span>
                    ) : null}
                    {group.info.label}
                  </span>
                ) : null}
                <ul
                  className="fa-wm-switcher-list"
                  aria-label={group.info?.label ?? messages.windows}
                >
                  {group.windows.map((entry) => {
                    const {
                      title,
                      subtitle,
                      icon: Icon,
                    } = describeWindow(entry.kind, entry.params, messages);
                    const subject = getWindowKind(entry.kind)?.renderSubtitle?.(entry.params);
                    return (
                      <li key={entry.id} className="fa-wm-switcher-row">
                        <ListRow
                          title={title}
                          meta={subject ? undefined : subtitle}
                          icon={Icon ? <Icon /> : undefined}
                          trailing={<Badge size="sm">{stateText(entry, messages)}</Badge>}
                          className="fa-wm-switcher-item"
                          selected={focusedId === entry.id && !entry.minimised}
                          onClick={() => choose(entry.id)}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<IconClose />}
                          aria-label={messages.close(title)}
                          onClick={() => void manager.close(entry.id)}
                        />
                        {/* Beside the row's button, not in it: a chip may be interactive. */}
                        {subject ? <div className="fa-wm-switcher-subject">{subject}</div> : null}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </Sheet.Body>
      </Sheet.Popup>
    </Sheet.Root>
  );
}
