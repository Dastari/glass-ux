import { useMessages } from "../../lib/i18n/index.js"
import { entitySettingsMessages } from "./messages.js"
import { useStore } from "@tanstack/react-form"
import { useCallback, useEffect, useRef, useState, type ComponentType, type PropsWithChildren, type ReactNode } from "react"
import { IconLock, IconRefresh, IconWarning } from "../../icons/generated/icons.js"
import { ActionButton, Button, type ButtonStatus } from "../button/index.js"
import { feedbackHold } from "../../lib/motion.js"
import { Dialog, SettingsSections, useDialogGuard, type SettingsSection } from "../dialog/index.js"
import { EntityIdentity, type EntityIdentityProps } from "../entity/index.js"
import { FieldSkeleton } from "../field/index.js"
import { blurThenChange } from "../form/index.js"
import { SettingRowSkeleton } from "../setting-row/index.js"
import { getPath, ownsField, SettingsSaveError, tabMarkers, type FieldMarkerState, type SettingsConflict, type TabMarker } from "./settings-state.js"

/** How long the step-up's ✓ shows before saving starts (mirrors --duration-slower). */
const VERIFIED_BEAT_MS = 450
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** The parts of a form's state the dialog reads. */
export interface SettingsFormState {
  /** Values rendered by the chart or multi-value control. */
  values: unknown
  fieldMeta: Record<string, FieldMarkerState | undefined>
  isDefaultValue: boolean
  isSubmitSuccessful: boolean
}

/** What the dialog needs from a `useAppForm` instance (any one fits). */
export interface EntitySettingsForm {
  formId: string
  /** Controlled view state, including loading, empty and error states. */
  state: SettingsFormState
  AppForm: ComponentType<PropsWithChildren>
  /** External store observed by the component. */
  store: {
    get(): SettingsFormState
    subscribe(listener: (value: SettingsFormState) => void): { unsubscribe(): void }
  }
  handleSubmit(): Promise<void>
  validateAllFields(cause: "submit"): Promise<unknown>
  reset(values?: never): void
  setFieldMeta(field: never, updater: never): void
}

type MetaWithErrors = { errorMap?: Record<string, unknown> } | undefined

/** Set (or clear, with undefined) the server's error on one field. */
function setServerError(form: EntitySettingsForm, name: string, message: string | undefined) {
  const updater = (prev: MetaWithErrors) => (prev ? { ...prev, errorMap: { ...prev.errorMap, onServer: message } } : prev)
  form.setFieldMeta(name as never, updater as never)
}

export interface EntitySettingsTab {
  value: string
  /** "General", "SNMP". */
  label: string
  /** Pass the icon without a size. */
  icon?: ReactNode
  /**
   * The form fields the tab edits, as names or prefixes ("snmp" covers "snmp.port"). They
   * drive the tab's dots: unsaved changes, and errors after a failed save. A tab that acts
   * on its own (Remove) lists none.
   */
  fields?: readonly string[]
  /** The tab's rows: stacked fields and setting rows, one per row (R15). */
  content: ReactNode
  /**
   * How this tab's pane lays out its content: `"wide"` (full pane width while keeping form row
   * rhythm and section gaps), `"form"` (single-column `--form-measure` cap), or `"fill"` (full
   * pane width and height so a `DataTable` scrolls inside its own body without a second dialog
   * scrollbar). Defaults to the dialog's `defaultTabLayout` (`"wide"`).
   */
  layout?: "form" | "wide" | "fill"
}

/** What `identity` takes: an EntityIdentity's props. The dialog chooses its tier and heading. */
export type EntitySettingsIdentity<T> = Omit<EntityIdentityProps<T>, "tier" | "heading" | "tabs" | "fill" | "size" | "onRemove" | "preview">

export interface EntitySettingsDialogProps<T = unknown> {
  /** Default auto selects a full viewport on a touch phone. Framed keeps the usual dialog or bottom sheet. */
  presentation?: "auto" | "framed" | "fullscreen"
  open: boolean
  /** Called with the next open state: `false` on Cancel (after the form resets) or on dismissal, which first asks to discard unsaved changes. Pair with `open`. */
  onOpenChange: (open: boolean) => void
  /**
   * Cancel asks before discarding unsaved changes, as closing does, instead of reverting at
   * once. Default false: Cancel is an explicit discard.
   */
  confirmOnCancel?: boolean
  /** The form every tab edits: one `useAppForm` with the entity's Zod schema. */
  form: EntitySettingsForm
  /**
   * `create` opens on a new record: the values given at open are the record, so Save reads
   * "Create" and works as soon as the form is valid, unchanged or not, and every tab with fields
   * shows its unsaved dot. Once created, the dialog edits the record. Default `edit`.
   */
  mode?: "edit" | "create"
  /** Tab definitions in display order. */
  tabs: readonly EntitySettingsTab[]
  /**
   * Default layout applied to tabs that do not declare their own `layout`.
   * `"wide"` (default) fills the pane width while keeping form row rhythm so `SettingRow` and
   * `SwitchRow` controls align with the trailing edge in `size="xl"` dialogs; individual fields'
   * `width` props still govern input length. Pass `"form"` to cap every tab at `--form-measure`.
   * @defaultValue "wide"
   */
  defaultTabLayout?: "form" | "wide" | "fill"
  /** The open tab, when it lives in the URL (`?settings=snmp`). */
  tab?: string
  /** Initially selected tab. */
  defaultTab?: string
  /** Called with the `value` of the tab the person selects. Pair with `tab` to control it; without `tab` the dialog tracks the tab itself. */
  onTabChange?: (tab: string) => void
  /**
   * The entity's identity as the header: its tile, name, state, facts and ActionBar, beside the
   * close button. At a narrow width it takes its compact tier, with the actions in one ⋯. It names
   * the dialog ("NST-C106 settings") and replaces `media`, `title` and `subtitle`. While `loading`
   * is true and neither `identity` nor `title`/`media`/`subtitle` is provided, the header renders
   * `EntityIdentity.Skeleton` automatically so the frame keeps its final height.
   */
  identity?: EntitySettingsIdentity<T>
  /** Controls in the header, before the close button, for a header without `identity`. */
  headerActions?: ReactNode
  /**
   * Nested dialogs triggered by header actions or tabs (confirmation prompts, action modals).
   * Rendered inside the dialog frame beside the unsaved-changes confirmation so they stay mounted
   * across tab switches.
   */
  dialogs?: ReactNode
  /**
   * Overrides the dialog's default accessible name (`"<name> settings"` when `identity` is given).
   * Useful for read-only detail dialogs or edit-only dialogs where "settings" does not fit.
   */
  "aria-label"?: string
  /** The entity's identity tile: its glyph or photo with the state dot. */
  media?: ReactNode
  /** Default "Settings". */
  title?: ReactNode
  /** Data only (R2.2): "NST-C106 · Northstar Studio". */
  subtitle?: ReactNode
  /** Names the entity in the discard question: "Discard changes to NST-C106?". */
  entityName?: string
  /** A save failed: the Save button shows ✕; put the reason in a toast here. */
  onSaveError?: (error: unknown) => void
  /** After a save is confirmed (the saved values are the new baseline). */
  onSaved?: () => void
  /** Tertiary footer actions on the left. */
  footerStart?: ReactNode
  size?: "lg" | "xl"
  /** Render in the page flow, open and non-modal (gallery specimens). */
  preview?: boolean
  /** The document is loading: every tab shows its skeleton and Save waits. */
  loading?: boolean
  /** Why saving is unavailable, while keeping populated fields editable. Blocks submission and verification; does not imply loading. */
  saveDisabledReason?: string
  /**
   * Fields (names or prefixes) that need MFA to change (PrivilegedWrite). While the
   * changes include one, Save reads "Verify and save" and runs `onVerify` first. Mark their
   * labels with PrivilegedMark. Reads never need it.
   */
  privileged?: readonly string[]
  /** The step-up: resolves once verified, throws if it was declined or failed. */
  onVerify?: () => Promise<void>
  /**
   * After a conflict (SettingsConflictError), reload the documents behind these fields: they
   * take the server's values and lose their edits; every other edit stays.
   */
  onReload?: (fields: readonly string[]) => Promise<void>
}

/** A tab's loading shape: the rows a settings tab usually starts with (R9.3). */
function TabSkeleton({ layout }: { layout: "form" | "wide" | "fill" }) {
  const messages = useMessages(entitySettingsMessages)

  return (
    <div
      className="fa-form-stack fa-entity-settings-tab"
      data-layout={layout === "wide" ? "wide" : undefined}
      role="group"
      aria-busy="true"
      aria-label={messages.loadingSettings}
    >
      <FieldSkeleton labelWidth="30%" />
      <FieldSkeleton labelWidth="22%" />
      <SettingRowSkeleton labelWidth="34%" />
    </div>
  )
}

/**
 * The options every settings form spreads into `useAppForm`: Glass UX's blur-then-change
 * validation. The dialog itself reveals errors after a refused save (it switches to the
 * first tab with an error and focuses the field), so no `onSubmitInvalid` is needed.
 */
export const settingsFormBehaviour = { validationLogic: blurThenChange }

/** The first invalid control inside one tab's panel. */
function focusFirstInvalidIn(panel: Element | null) {
  // A section (FormGroup) is not a field: look inside it for the invalid field itself.
  const field = panel?.querySelector(".fa-field[data-invalid], .fa-fieldset:not([data-variant='section']):has([data-invalid]), .fa-setting-row:has([aria-invalid='true'])")
  const target = field?.querySelector<HTMLElement>(
    "input:not([type='hidden']):not([tabindex='-1']):not([aria-hidden='true']):not([readonly]), textarea, button:not([tabindex='-1']), [role='slider'], [tabindex='0'], input"
  )
  target?.focus({ focusVisible: true } as FocusOptions)
}

/**
 * Every entity's Settings dialog (R12.6, glass-ux-components-plan §5.1): an `lg` dialog whose
 * header is the entity's identity tile with "Settings" and a data subtitle, an L3 tab rail,
 * and Cancel / Save. One form spans every tab, so Save sends one document.
 *
 * - A tab with unsaved changes shows a neutral dot; after a refused save, tabs with errors
 *   show a danger dot, the dialog opens the first of them and focuses the field.
 * - Server errors (`SettingsSaveError.fieldErrors`) appear at their fields and clear as the
 *   field changes.
 * - Save is disabled until something changes, then confirms in place (R15.10). Changes to
 *   privileged fields (reassignment, credentials, routing) make it "Verify and save": a
 *   step-up first, then the save.
 * - A save refused because someone else saved first (SettingsConflictError) keeps the
 *   edits and says so beside Save, with Reload.
 * - Closing with unsaved changes asks first (R13.7). Cancel reverts and closes, or with
 *   `confirmOnCancel` asks first too.
 * - On phones it is a bottom sheet; the rail becomes chips, or a picker past six tabs.
 */
export function EntitySettingsDialog<T = unknown>({
  presentation = "auto",
  open,
  onOpenChange,
  confirmOnCancel = false,
  form,
  tabs,
  defaultTabLayout = "wide",
  tab,
  defaultTab,
  onTabChange,
  identity,
  headerActions,
  dialogs,
  "aria-label": ariaLabel,
  media,
  title: titleProp,
  subtitle,
  entityName: entityNameProp,
  onSaveError,
  onSaved,
  footerStart,
  size = "lg",
  preview = false,
  loading = false,
  saveDisabledReason,
  privileged = [],
  onVerify,
  onReload,
  mode = "edit",
}: EntitySettingsDialogProps<T>) {
  const entityName = entityNameProp ?? identity?.name
  const messages = useMessages(entitySettingsMessages)
  const title = titleProp ?? messages.settings
  const showIdentitySkeleton =
    loading && !identity && titleProp === undefined && media === undefined && subtitle === undefined
  const dialogLabel =
    ariaLabel ??
    (identity
      ? messages.entitySettings(identity.name)
      : showIdentitySkeleton
        ? messages.loadingSettings
        : undefined)
  const sectionsLabel =
    ariaLabel ?? (entityName ? messages.entitySettings(entityName) : messages.settingsSections)

  const [innerTab, setInnerTab] = useState(defaultTab ?? tabs[0]?.value ?? "")
  const requested = tab ?? innerTab
  const current = tabs.some((entry) => entry.value === requested) ? requested : (tabs[0]?.value ?? "")
  const [status, setStatus] = useState<ButtonStatus>("idle")
  const [phase, setPhase] = useState<"verify" | "save">("save")
  const [conflicts, setConflicts] = useState<readonly SettingsConflict[]>([])
  /** Tabs whose documents just saved: a ✓ dot for the feedback hold. */
  const [savedTabs, setSavedTabs] = useState<readonly string[]>([])
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(savedTimer.current), [])
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const rootRef = useRef<HTMLDivElement>(null)
  /** Server errors shown at fields: the value each had when the server refused it. */
  const serverErrors = useRef(new Map<string, unknown>())
  useEffect(() => () => clearTimeout(holdTimer.current), [])

  const values = useStore(form.store, (state) => state.values)
  const fieldMeta = useStore(form.store, (state) => state.fieldMeta)
  const unchanged = useStore(form.store, (state) => state.isDefaultValue)
  const dirty = !unchanged
  // A new record is unsaved until it is created, whether or not a field changed.
  const [created, setCreated] = useState(false)
  useEffect(() => {
    if (!open) setCreated(false)
  }, [open])
  const creating = mode === "create" && !created
  // Field meta, not `form.options`: a useAppForm instance keeps a copy of its first options.
  const markers = tabMarkers(tabs, fieldMeta)
  if (creating) for (const entry of tabs) if (entry.fields?.length && !markers[entry.value]) markers[entry.value] = "dirty"
  for (const value of savedTabs) if (!markers[value]) markers[value] = "saved"
  const tabOf = (fields: readonly string[]) => tabs.find((entry) => fields.some((field) => ownsField(entry.fields ?? [], field)))
  for (const conflict of conflicts) {
    const owner = tabOf(conflict.fields)
    if (owner) markers[owner.value] = "error"
  }
  const needsVerify = Boolean(onVerify) && Object.entries(fieldMeta).some(([name, meta]) => meta?.isDefaultValue === false && ownsField(privileged, name))

  const select = (next: string) => {
    if (tab === undefined) setInnerTab(next)
    onTabChange?.(next)
  }

  const clearServerError = useCallback(
    (name: string) => {
      serverErrors.current.delete(name)
      setServerError(form, name, undefined)
    },
    [form]
  )

  // A server error clears as soon as its field changes.
  useEffect(() => {
    for (const [name, refused] of serverErrors.current) {
      if (getPath(values, name) !== refused) clearServerError(name)
    }
  }, [values, clearServerError])

  const hold = (next: ButtonStatus) => {
    setStatus(next)
    clearTimeout(holdTimer.current)
    holdTimer.current = setTimeout(() => setStatus("idle"), feedbackHold())
  }

  /** Open the first tab with an error (the current one if it has any) and focus its field. */
  const revealErrors = () => {
    const now = tabMarkers(tabs, form.state.fieldMeta)
    const errored = tabs.filter((entry) => now[entry.value] === "error").map((entry) => entry.value)
    if (!errored.length) return
    const target = errored.includes(current) ? current : errored[0]!
    select(target)
    requestAnimationFrame(() => requestAnimationFrame(() => focusFirstInvalidIn(rootRef.current?.closest(".fa-dialog")?.querySelector(`[data-settings-tab="${CSS.escape(target)}"]`) ?? null)))
  }

  const markSaved = (saved: readonly string[]) => {
    clearTimeout(savedTimer.current)
    setSavedTabs(saved)
    savedTimer.current = setTimeout(() => setSavedTabs([]), feedbackHold())
  }

  const save = async () => {
    if (status === "pending" || loading || saveDisabledReason) return
    // The tabs this save is for: the ones with changes now.
    const dirtyTabs = tabs
      .filter((entry) => (creating && entry.fields?.length) || tabMarkers([entry], form.state.fieldMeta)[entry.value] === "dirty")
      .map((entry) => entry.value)
    for (const name of serverErrors.current.keys()) clearServerError(name)
    clearTimeout(holdTimer.current)
    setPhase("save")
    setStatus("pending")
    try {
      await form.validateAllFields("submit")
      // Never ask for MFA to save something the form already refuses.
      if (Object.values(form.state.fieldMeta).some((meta) => (meta?.errors ?? []).some(Boolean))) {
        setStatus("idle")
        revealErrors()
        return
      }
      if (needsVerify && onVerify) {
        setPhase("verify")
        await onVerify()
        setStatus("success")
        await sleep(VERIFIED_BEAT_MS)
        setPhase("save")
        setStatus("pending")
      }
      await form.handleSubmit()
      if (form.state.isSubmitSuccessful) {
        form.reset(form.state.values as never)
        if (creating) setCreated(true)
        hold("success")
        setConflicts([])
        markSaved(dirtyTabs)
        onSaved?.()
      } else {
        setStatus("idle")
        revealErrors()
      }
    } catch (error) {
      hold("error")
      if (error instanceof SettingsSaveError) {
        // Each tab's document has its own outcome: saved (✓), refused fields, or a conflict.
        markSaved(tabs.filter((entry) => error.saved.some((field) => ownsField(entry.fields ?? [], field))).map((entry) => entry.value))
        for (const [name, message] of Object.entries(error.fieldErrors)) {
          serverErrors.current.set(name, getPath(form.state.values, name))
          setServerError(form, name, message)
        }
        // Someone else saved first: the edits stay; the tab is marked and Save says so with Reload.
        setConflicts(error.conflicts)
        if (error.conflicts.length && !Object.keys(error.fieldErrors).length) {
          const owner = tabOf(error.conflicts[0]?.fields ?? [])
          if (owner && owner.value !== current) select(owner.value)
          return
        }
      }
      onSaveError?.(error)
      revealErrors()
    }
  }

  const guard = useDialogGuard({
    open,
    onOpenChange,
    dirty,
    onDiscard: () => form.reset(),
    title: entityName ? messages.discardEntityTitle(entityName) : messages.discardTitle,
    description: messages.discardDescription,
  })

  const sections: SettingsSection[] = tabs.map((entry) => {
    const tabLayout = entry.layout ?? defaultTabLayout
    return {
      value: entry.value,
      label: entry.label,
      icon: entry.icon,
      layout: tabLayout,
      marker: markers[entry.value] as TabMarker | undefined,
      content: loading ? (
        <TabSkeleton layout={tabLayout} />
      ) : (
        <div
          className={tabLayout === "fill" ? "fa-entity-settings-tab" : "fa-form-stack fa-entity-settings-tab"}
          data-settings-tab={entry.value}
          data-layout={tabLayout === "form" ? undefined : tabLayout}
        >
          {entry.content}
        </div>
      ),
    }
  })

  const conflict = conflicts.find((entry) => tabOf(entry.fields)?.value === current) ?? conflicts[0]
  const conflictTab = conflict ? tabOf(conflict.fields) : undefined
  const conflictNotice = conflict ? (
    <div className="fa-entity-settings-conflict" role="status" data-testid="settings-conflict">
      <IconWarning className="fa-entity-settings-conflict-icon" />
      <span className="fa-entity-settings-conflict-text">
        {messages.conflictNotice(conflictTab && conflictTab.value !== current ? conflictTab.label : undefined, conflict.changedBy)} </span>
      {onReload ? (
        <ActionButton
          size="sm"
          variant="secondary"
          icon={<IconRefresh />}
          onAction={async () => {
            await onReload(conflict.fields)
            setConflicts((list) => list.filter((entry) => entry !== conflict))
          }}
        >
          {messages.reload} </ActionButton>
      ) : null}
    </div>
  ) : null

  const body = (
    <form.AppForm>
      <form
        noValidate
        className="fa-entity-settings-form"
        data-form={form.formId}
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          void save()
        }}
      >
        <div ref={rootRef} hidden />
        {identity ? (
          <Dialog.Header identity={<EntityIdentity<T> {...identity} tier="auto" heading="h2" />}>{headerActions}</Dialog.Header>
        ) : showIdentitySkeleton ? (
          <Dialog.Header identity={<EntityIdentity.Skeleton tier="auto" actions={headerActions === undefined} />}>
            {headerActions}
          </Dialog.Header>
        ) : (
          <Dialog.Header media={media} title={title} subtitle={subtitle}>
            {headerActions}
          </Dialog.Header>
        )}
        <SettingsSections sections={sections} section={current} onSectionChange={select} label={sectionsLabel} keepMounted />
        <Dialog.Footer start={conflictNotice ?? footerStart}>
          <Button
            type="button"
            onClick={() => {
              // Through the guard: a dirty form asks first, and discarding resets it.
              if (confirmOnCancel) return guard.rootProps.onOpenChange(false)
              form.reset()
              onOpenChange(false)
            }}
          >
            {messages.cancel} </Button>
          <Button
            type="submit"
            variant="primary"
            icon={needsVerify ? <IconLock /> : undefined}
            status={status}
            pendingLabel={phase === "verify" ? messages.verifying : creating ? messages.creating : messages.saving}
            successLabel={phase === "verify" ? messages.verified : mode === "create" && (creating || created) ? messages.created : messages.saved}
            errorLabel={creating ? messages.notCreated : messages.notSaved}
            disabledReason={loading ? messages.loadingSettings : saveDisabledReason || (!dirty && !creating && status === "idle" ? messages.noChangesToSave : undefined)}
            data-verify={needsVerify ? "" : undefined}
          >
            {needsVerify ? messages.verifyAndSave : creating ? messages.create : messages.save}
          </Button>
        </Dialog.Footer>
      </form>
    </form.AppForm>
  )

  if (preview) {
    return (
      <Dialog.Preview size={size} kind="settings">
        {body}
        {guard.confirm}
        {dialogs}
      </Dialog.Preview>
    )
  }
  return (
    <Dialog.Root {...guard.rootProps}>
      {/* Focus starts on the open tab, not the Close button: its tooltip would take the first Esc. */}
      <Dialog.Popup presentation={presentation} size={size} kind="settings" aria-label={dialogLabel} initialFocus={() => rootRef.current?.closest(".fa-dialog")?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ?? true}>
        {body}
        {guard.confirm}
        {dialogs}
      </Dialog.Popup>
    </Dialog.Root>
  )
}

export type { TabMarker }
