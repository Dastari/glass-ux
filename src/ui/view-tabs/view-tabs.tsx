import { useState, type FormEvent, type ReactNode } from "react"
import { IconMoreHorizontal } from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/use-messages.js"
import { Button } from "../button/index.js"
import { Dialog } from "../dialog/index.js"
import { Field } from "../field/index.js"
import { Input } from "../input/index.js"
import { Menu } from "../menu/index.js"
import { Tabs } from "../tabs/index.js"
import { ToneDot } from "../tone-dot/index.js"
import { viewTabsMessages, type ViewTabsMessages } from "./messages.js"

/** One tab of `ViewTabs`. `useSavedViews().views` has this shape. */
export interface ViewTabsView {
  id: string
  label: string
  /** Rows the view matches now, shown after the label. */
  count?: number
  /** An exception view: while `count` is above zero, a dot of this tone marks the tab. */
  attention?: "danger" | "warning"
  /** The view has unsaved edits: the tab and the menu button show the unsaved dot. */
  edited?: boolean
  /** Shipped with the screen: the menu offers no Delete. */
  builtIn?: boolean
}

export interface ViewTabsProps {
  /** The views, in order. */
  views: readonly ViewTabsView[]
  /** The open view's id. */
  selectedId: string
  /** Called when the person opens another view. */
  onSelectedIdChange: (id: string) => void
  /** Saves the open view's edits. Without it the menu offers no Save changes. */
  onSave?: () => void
  /** Saves the open view's query as a new view with this name. Without it the menu offers no Save as. */
  onSaveAs?: (label: string) => void
  /** Drops the open view's edits. Without it the menu offers no Reset. */
  onReset?: () => void
  /** Deletes a view. Without it the menu offers no Delete. */
  onRemove?: (id: string) => void
  /** Controls after the menu on the same line, such as a lens switch. */
  end?: ReactNode
  /** Names the tab list. */
  "aria-label": string
  /** Replaces built-in wording. */
  labels?: Partial<ViewTabsMessages>
  /** The locale of built-in wording. Default: the app's. */
  locale?: string
  className?: string
}

/**
 * Saved views as a tab strip, each with its live count, and one menu after the strip that saves,
 * saves as a new view, resets or deletes the open view. An exception view (`attention`) shows a
 * tone dot while it matches anything, so the views that need someone are the first row of the
 * screen. An edited view shows the unsaved dot on its tab and on the menu button.
 *
 * Tabs that do not fit move into the strip's More menu, keeping their dots. The strip selects
 * views only: draw the open view's rows in a panel below it, with `useSavedViews` holding the
 * views and their edits.
 */
export function ViewTabs({
  views,
  selectedId,
  onSelectedIdChange,
  onSave,
  onSaveAs,
  onReset,
  onRemove,
  end,
  "aria-label": label,
  labels,
  locale,
  className,
}: ViewTabsProps) {
  const t = useMessages(viewTabsMessages, { labels, locale })
  const selected = views.find((view) => view.id === selectedId) ?? views[0]
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState("")
  const [error, setError] = useState(false)
  const remove = selected && onRemove && !selected.builtIn ? () => onRemove(selected.id) : undefined
  const menu = selected && (onSave || onSaveAs || onReset || remove)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError(true)
      return
    }
    onSaveAs?.(trimmed)
    setNaming(false)
  }

  return (
    <div className={cx("fa-view-tabs", className)}>
      <Tabs.Root value={selected?.id} onValueChange={(value) => onSelectedIdChange(String(value))} className="fa-view-tabs-strip">
        <Tabs.List
          aria-label={label}
          items={views.map((view) => ({
            value: view.id,
            label: view.label,
            count: view.count,
            unsaved: view.edited,
            status: view.attention && view.count ? { tone: view.attention, label: t.needsAttention } : undefined,
          }))}
        />
      </Tabs.Root>
      {menu ? (
        <Menu.Root>
          <span className="fa-view-tabs-menu">
            <Menu.Trigger
              render={
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<IconMoreHorizontal />}
                  aria-label={selected.edited ? t.optionsEdited(selected.label) : t.options(selected.label)}
                />
              }
            />
            {/* The dot sits on the button in a box of its own, so nothing moves when it shows. */}
            {selected.edited ? <ToneDot tone="accent" overlay /> : null}
          </span>
          <Menu.Popup>
            {onSave ? (
              <Menu.Item disabled={!selected.edited} onClick={onSave}>
                {t.saveChanges(selected.label)}
              </Menu.Item>
            ) : null}
            {onSaveAs ? (
              <Menu.Item
                onClick={() => {
                  setName("")
                  setError(false)
                  setNaming(true)
                }}
              >
                {t.saveAsNew}
              </Menu.Item>
            ) : null}
            {onReset ? (
              <Menu.Item disabled={!selected.edited} onClick={onReset}>
                {t.reset(selected.label)}
              </Menu.Item>
            ) : null}
            {remove ? (
              <Menu.Item tone="danger" onClick={remove}>
                {t.remove(selected.label)}
              </Menu.Item>
            ) : null}
          </Menu.Popup>
        </Menu.Root>
      ) : null}
      {end ? <div className="fa-view-tabs-end">{end}</div> : null}
      {onSaveAs ? (
        <Dialog.Root open={naming} onOpenChange={setNaming}>
          <Dialog.Popup size="sm">
            <form onSubmit={submit} noValidate>
              <Dialog.Header title={t.saveTitle} />
              <Dialog.Body>
                <Field label={t.name} error={error ? t.nameRequired : undefined}>
                  <Input
                    value={name}
                    onValueChange={(value) => {
                      setName(value)
                      if (value.trim()) setError(false)
                    }}
                    autoFocus
                    required
                  />
                </Field>
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.Close render={<Button>{t.cancel}</Button>} />
                <Button type="submit" variant="primary">
                  {t.save}
                </Button>
              </Dialog.Footer>
            </form>
          </Dialog.Popup>
        </Dialog.Root>
      ) : null}
    </div>
  )
}
