import { useScreenPresentation } from "../../lib/use-screen-presentation.js"
import { useImperativeHandle, useRef, type KeyboardEvent, type ReactNode, type Ref } from "react"
import { useAnnounce } from "../../hooks/use-announce.js"
import { IconChevronDown, IconChevronUp, IconClose, IconMaximise } from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/use-messages.js"
import { numberFormat } from "../../lib/locale/intl.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { Button, type ButtonProps } from "../button/index.js"
import { shortcutAllowed } from "../kbd/shortcut.js"
import { Panel, PanelBody, PanelFooter, PanelHeader } from "../surface/index.js"
import { Tooltip } from "../tooltip/index.js"
import { recordPaneMessages, type RecordPaneMessages } from "./messages.js"
import type { RecordStepper } from "./stepper.js"

/** A button in RecordPane's footer that acts on the record. */
export interface RecordPaneAction {
  id: string
  label: string
  /**
   * One character that runs the action while focus is in the pane ("a"). Shown in the button's
   * tooltip. Off while the person has switched character-key shortcuts off.
   */
  shortcut?: string
  variant?: ButtonProps["variant"]
  icon?: ReactNode
  disabled?: boolean
  /** Runs the action. To move on to the next record, call the stepper's `advance` first. */
  onRun: () => void
}

export interface RecordPaneProps {
  /** Default auto selects a record spanning the phone screen. Beside a collection the pane stays framed. */
  presentation?: "auto" | "framed" | "fullscreen"
  /** The record's name, as the pane's heading. */
  title: ReactNode
  /** A line under the title: its code, its place. */
  description?: ReactNode
  /** Where the record sits in the collection's order, from `useRecordStepper`. Leave out for no position or stepping. */
  stepper?: RecordStepper
  /** Closes the pane. Escape in the pane calls it too. Return focus to what opened the pane. */
  onClose?: () => void
  /** Opens the record on its own page: shows an expand button. */
  onExpand?: () => void
  /** Footer buttons that act on the record, in order; the primary one last. */
  actions?: readonly RecordPaneAction[]
  /** The record's body. It scrolls between the header and the actions. */
  children: ReactNode
  /** Names the pane. Default: "Record". */
  "aria-label"?: string
  /** Moves focus into the pane when it opens or the host focuses it after a row opens it. */
  ref?: Ref<HTMLElement>
  /** Replaces built-in wording. */
  labels?: Partial<RecordPaneMessages>
  /** The locale of built-in wording and numbers. Default: the app's. */
  locale?: string
  className?: string
}

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) ||
    target.closest("[role=menu],[role=listbox],[role=dialog],[role=grid],[role=combobox]") !== null)

/**
 * A record beside its collection: a Panel with the record's title, where it sits in the current
 * order ("4 of 11") with previous and next, a scrolling body and a footer of actions. A view such
 * as "Awaiting sign-off" plus this pane is a triage queue: each action acts, then `advance` opens
 * the next record.
 *
 * While focus is in the pane (and not in a field, menu or grid), J opens the next record, K the
 * previous one, Escape closes it, and each action's `shortcut` runs it. The keys stay in the pane,
 * so they never compete with the table's or the page's. Give the pane a bounded height.
 */
export function RecordPane({
  presentation = "auto",
  title,
  description,
  stepper,
  onClose,
  onExpand,
  actions = [],
  children,
  "aria-label": label,
  ref,
  labels,
  locale: localeProp,
  className,
}: RecordPaneProps) {
  const root = useRef<HTMLElement>(null)
  useImperativeHandle(ref, () => root.current!, [])
  const screen = useScreenPresentation(presentation, root)
  const appLocale = useLocale()
  const locale = localeProp ?? appLocale
  const t = useMessages(recordPaneMessages, { labels, locale })
  const announce = useAnnounce()
  const format = (value: number) => numberFormat(locale).format(value)

  const step = (offset: 1 | -1) => {
    if (!stepper || stepper.index < 0) return
    const target = stepper.index + offset
    if (target < 0 || target >= stepper.total) return
    if (offset > 0) stepper.next()
    else stepper.previous()
    announce(t.stepped({ position: format(target + 1), total: format(stepper.total) }), { key: "record-step" })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === "Escape") {
      if (!onClose) return
      onClose()
      event.preventDefault()
      return
    }
    if (typing(event.target)) return
    const key = event.key.toLowerCase()
    if (key.length !== 1 || !shortcutAllowed(key)) return
    if (key === "j" && stepper?.hasNext) step(1)
    else if (key === "k" && stepper?.hasPrevious) step(-1)
    else {
      const action = actions.find((candidate) => candidate.shortcut?.toLowerCase() === key && !candidate.disabled)
      if (!action) return
      action.onRun()
    }
    event.preventDefault()
  }

  const position = stepper
    ? stepper.index < 0
      ? t.notInOrder
      : t.position({ position: format(stepper.index + 1), total: format(stepper.total) })
    : null

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the pane's own keys (J, K, Escape, action shortcuts) while focus is inside it
    <Panel ref={root} data-screen={screen ? "" : undefined} scroll tabIndex={-1} aria-label={label ?? t.record} className={cx("fa-record-pane", className)} onKeyDown={onKeyDown}>
      <PanelHeader
        title={title}
        description={description}
        actions={
          <div className="fa-record-pane-nav">
            {position ? <span className="fa-record-pane-position">{position}</span> : null}
            {stepper ? (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<IconChevronUp />}
                  aria-label={t.previous}
                  aria-keyshortcuts="K"
                  disabled={!stepper.hasPrevious}
                  focusableWhenDisabled
                  onClick={() => step(-1)}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<IconChevronDown />}
                  aria-label={t.next}
                  aria-keyshortcuts="J"
                  disabled={!stepper.hasNext}
                  focusableWhenDisabled
                  onClick={() => step(1)}
                />
              </>
            ) : null}
            {onExpand ? <Button className="fa-record-pane-expand" size="sm" variant="ghost" icon={<IconMaximise />} aria-label={t.expand} onClick={onExpand} /> : null}
            {onClose ? <Button size="sm" variant="ghost" icon={<IconClose />} aria-label={t.close} aria-keyshortcuts="Escape" onClick={onClose} /> : null}
          </div>
        }
      />
      <PanelBody>{children}</PanelBody>
      {actions.length ? (
        <PanelFooter className="fa-record-pane-actions">
          {actions.map((action) => {
            const shortcut = action.shortcut?.toUpperCase()
            return (
              <Tooltip key={action.id} content={action.label} shortcut={shortcut} enabled={Boolean(shortcut)}>
                <Button size="sm" variant={action.variant ?? "secondary"} icon={action.icon} disabled={action.disabled} aria-keyshortcuts={shortcut} onClick={action.onRun}>
                  {action.label}
                </Button>
              </Tooltip>
            )
          })}
        </PanelFooter>
      ) : null}
    </Panel>
  )
}
