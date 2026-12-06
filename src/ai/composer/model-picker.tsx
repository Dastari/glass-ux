import { Popover as BasePopover } from "@base-ui/react/popover"
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import {
  IconCheck,
  IconChevronDown,
  IconChevronUp,
  IconSearch,
  IconSettings,
  IconSparkle,
  IconStar,
} from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { isRtl } from "../../lib/direction.js"
import { useMessages } from "../../lib/i18n/index.js"
import { Button } from "../../ui/button/index.js"
import { Kbd } from "../../ui/kbd/index.js"
import { Menu } from "../../ui/menu/index.js"
import { Popover } from "../../ui/popover/index.js"
import { Tooltip } from "../../ui/tooltip/index.js"
import { TruncatedText } from "../../ui/truncated-text/index.js"
import { composerMessages } from "./messages.js"

/** One selectable model provider or category shown on the picker's left rail. */
export interface ComposerModelProvider {
  id: string
  label: string
  /** Provider emblem or icon shown on the rail and beside its models. */
  icon?: ReactNode
}

/** One secondary option (such as thinking or reasoning effort) for a model. */
export interface ComposerModelEffort {
  id: string
  label: string
  /** Short explanation shown under the label when provided. */
  description?: string
  /** Disables selecting this effort level. */
  disabled?: boolean
  /** Why this effort level is disabled; implies `disabled` and shows a tooltip on hover and focus. */
  disabledReason?: string
}

/** One selectable model option in the interactive multi-pane model picker. */
export interface ComposerModelOption {
  id: string
  /** Full display name shown in the list: "Gemini 4 Neon", "Claude Sonnet 5.5". */
  name: string
  /** Compact name for the toolbar trigger pill: "4 Neon". Defaults to `name`. */
  shortName?: string
  /** Provider id matching a `ComposerModelProvider.id`. */
  provider?: string
  /** Optional model or provider icon (falls back to its provider's icon). */
  icon?: ReactNode
  /** Optional runtime or provider label used for search and metadata. */
  runtime?: string
  /** Secondary reasoning / thinking effort levels supported by this model. */
  efforts?: ComposerModelEffort[]
  /** Heading above the secondary options pane. Defaults to localized "Thinking level". */
  effortLabel?: string
  /** Default effort id selected when switching to this model without an explicit effort. */
  defaultEffort?: string
  /** Short trailing note or badge text (e.g. "Fast"). */
  badge?: string
  /** Whether the model appears in the Favorites rail view. */
  favorite?: boolean
  /** Optional shortcut hint displayed at the row's trailing edge (e.g. "Ctrl+1"). */
  shortcut?: string
  /** Disables selecting this model. */
  disabled?: boolean
  /** Why this model is disabled; implies `disabled` and shows a tooltip on hover and focus. */
  disabledReason?: string
}

/** One execution or access mode shown in the picker's footer bar (e.g. "Full access", "Plan"). */
export interface ComposerAccessMode {
  id: string
  label: string
  description?: string
  icon?: ReactNode
  tone?: "default" | "warning" | "accent"
}

export interface ComposerModelPickerProps {
  /** Available models shown in the searchable list. */
  models: ComposerModelOption[]
  /** Optional provider groups shown as the left icon rail. */
  providers?: ComposerModelProvider[]
  /** Currently selected model id. */
  value?: string
  /** Called when the person picks a model (and optionally its effort). */
  onValueChange: (modelId: string, effortId?: string) => void
  /** Currently selected reasoning / thinking effort id for the active model. */
  effort?: string
  /** Called when the person changes the active model's reasoning / thinking effort. */
  onEffortChange?: (effortId: string) => void
  /** Called when the person stars or unstars a model. Supplying it shows star toggles on rows. */
  onToggleFavorite?: (modelId: string) => void
  /** Optional execution / permission modes shown in the picker footer. */
  accessModes?: ComposerAccessMode[]
  /** Active access mode id. */
  accessMode?: string
  /** Called when the person changes the access mode. */
  onAccessModeChange?: (modeId: string) => void
  /** Optional AI settings button shown in the footer. */
  onOpenSettings?: () => void
  /** Disables opening the picker while keeping its name and reason. */
  disabledReason?: string
  /** Alignment of the popover relative to the trigger. @defaultValue "end" */
  align?: "start" | "center" | "end"
  className?: string
}

const FAVORITES_TAB = "__favorites__"
const ALL_TAB = "__all__"

/** True when a model option is disabled directly or via a disabledReason. */
export function isModelOptionDisabled(option: Pick<ComposerModelOption, "disabled" | "disabledReason">): boolean {
  return Boolean(option.disabled || option.disabledReason)
}

/** True when an effort option is disabled directly or via a disabledReason. */
function isEffortOptionDisabled(option: Pick<ComposerModelEffort, "disabled" | "disabledReason">): boolean {
  return Boolean(option.disabled || option.disabledReason)
}

/** Parse a simple modifier+key chord such as "Ctrl+1" or "Alt+2" and test a KeyboardEvent. */
export function matchesModelShortcut(event: KeyboardEvent | globalThis.KeyboardEvent, shortcut: string | undefined): boolean {
  if (!shortcut) return false
  const parts = shortcut
    .split("+")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
  if (parts.length < 2) return false
  const key = parts[parts.length - 1]!
  const mods = new Set(parts.slice(0, -1))
  const wantCtrl = mods.has("ctrl") || mods.has("control")
  const wantMeta = mods.has("meta") || mods.has("cmd") || mods.has("command")
  const wantAlt = mods.has("alt") || mods.has("option")
  const wantShift = mods.has("shift")
  const wantMod = mods.has("mod")
  if (wantMod) {
    if (!(event.metaKey || event.ctrlKey)) return false
  } else {
    if (event.ctrlKey !== wantCtrl || event.metaKey !== wantMeta) return false
  }
  if (event.altKey !== wantAlt || event.shiftKey !== wantShift) return false
  return event.key.toLowerCase() === key
}

/**
 * Interactive multi-pane model, thinking-level and access-mode picker for AI composers.
 * Combines a left provider/favorites rail, a searchable keyboard-navigable model list with
 * optional shortcut hints, a secondary reasoning-effort pane and a footer mode selector.
 */
export function ComposerModelPicker({
  models,
  providers = [],
  value,
  onValueChange,
  effort,
  onEffortChange,
  onToggleFavorite,
  accessModes = [],
  accessMode,
  onAccessModeChange,
  onOpenSettings,
  disabledReason,
  align = "end",
  className,
}: ComposerModelPickerProps) {
  const messages = useMessages(composerMessages)
  const listId = useId()
  const searchRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)

  const providerMap = useMemo(() => new Map(providers.map((provider) => [provider.id, provider])), [providers])

  const selectedModel = useMemo(
    () => models.find((item) => item.id === value) ?? models[0],
    [models, value],
  )

  const hasFavorites = useMemo(
    () => Boolean(onToggleFavorite) || models.some((item) => item.favorite),
    [models, onToggleFavorite],
  )

  const showRail = providers.length > 0 || hasFavorites

  const defaultRail = useMemo(() => {
    if (selectedModel?.provider && providerMap.has(selectedModel.provider)) return selectedModel.provider
    if (hasFavorites && models.some((item) => item.favorite)) return FAVORITES_TAB
    return providers[0]?.id ?? ALL_TAB
  }, [selectedModel?.provider, providerMap, hasFavorites, models, providers])

  const [rail, setRail] = useState<string>(defaultRail)

  // Reset search and sync rail to the current model's provider whenever the popover opens.
  useEffect(() => {
    if (!open) return
    setQuery("")
    setRail(defaultRail)
    const frame = requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [open, defaultRail])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return models.filter((item) => {
      if (!q && showRail) {
        if (rail === FAVORITES_TAB && !item.favorite) return false
        if (rail !== FAVORITES_TAB && rail !== ALL_TAB && item.provider !== rail) return false
      }
      if (!q) return true
      const providerLabel = item.provider ? (providerMap.get(item.provider)?.label ?? item.provider) : ""
      return (
        item.name.toLowerCase().includes(q) ||
        (item.shortName?.toLowerCase().includes(q) ?? false) ||
        (item.runtime?.toLowerCase().includes(q) ?? false) ||
        providerLabel.toLowerCase().includes(q)
      )
    })
  }, [models, query, rail, showRail, providerMap])

  useEffect(() => {
    const index = filtered.findIndex((item) => item.id === selectedModel?.id)
    setActiveIndex(index >= 0 ? index : 0)
  }, [filtered, selectedModel?.id])

  const highlightedModel = filtered[activeIndex] ?? selectedModel
  const effortModel = selectedModel?.efforts?.length
    ? selectedModel
    : highlightedModel?.efforts?.length
      ? highlightedModel
      : undefined
  const activeEffortId = effort ?? effortModel?.defaultEffort ?? effortModel?.efforts?.[0]?.id
  const activeEffort = effortModel?.efforts?.find((item) => item.id === activeEffortId)

  const currentAccessMode = useMemo(
    () => accessModes.find((item) => item.id === accessMode) ?? accessModes[0],
    [accessModes, accessMode],
  )

  const iconFor = (item: ComposerModelOption | undefined) =>
    item?.icon ?? (item?.provider ? providerMap.get(item.provider)?.icon : undefined)

  const selectModel = (item: ComposerModelOption) => {
    if (isModelOptionDisabled(item)) return
    const currentOk = item.efforts?.some((option) => option.id === effort && !isEffortOptionDisabled(option))
    const defaultOk =
      item.defaultEffort &&
      item.efforts?.some((option) => option.id === item.defaultEffort && !isEffortOptionDisabled(option))
    const nextEffort = currentOk
      ? effort
      : defaultOk
        ? item.defaultEffort
        : (item.efforts?.find((option) => !isEffortOptionDisabled(option))?.id ?? item.defaultEffort ?? item.efforts?.[0]?.id)
    onValueChange(item.id, nextEffort)
    if (!item.efforts?.length) setOpen(false)
  }

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    for (const item of models) {
      if (!isModelOptionDisabled(item) && matchesModelShortcut(event, item.shortcut)) {
        event.preventDefault()
        selectModel(item)
        return
      }
    }
    if (!filtered.length) return
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActiveIndex((current) => (current + 1) % filtered.length)
      return
    }
    if (event.key === "ArrowUp") {
      event.preventDefault()
      setActiveIndex((current) => (current - 1 + filtered.length) % filtered.length)
      return
    }
    if (event.key === "Enter") {
      const target = filtered[activeIndex]
      if (target && !isModelOptionDisabled(target)) {
        event.preventDefault()
        selectModel(target)
      }
      return
    }
    const forwardKey = isRtl(event.currentTarget) ? "ArrowLeft" : "ArrowRight"
    if (event.key === forwardKey && !query && effortModel?.efforts?.length) {
      const side = event.currentTarget.closest(".fa-ai-picker")?.querySelector(".fa-ai-picker-side")
      const firstEffort =
        side?.querySelector<HTMLButtonElement>("button:not([data-disabled])") ??
        side?.querySelector<HTMLButtonElement>("button")
      if (firstEffort) {
        event.preventDefault()
        firstEffort.focus()
      }
    }
  }

  const triggerLabel = selectedModel?.shortName ?? selectedModel?.name ?? messages.modelLabel
  const triggerFullLabel = activeEffort ? `${triggerLabel} ${activeEffort.label}` : triggerLabel
  const hasFooter = accessModes.length > 0 || Boolean(onOpenSettings)

  return (
    <BasePopover.Root open={open} onOpenChange={setOpen}>
      <BasePopover.Trigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className={cx("fa-ai-composer-tool fa-ai-composer-model-pill", className)}
            aria-label={messages.model(triggerFullLabel)}
            tooltip={selectedModel ? messages.modelSummary(selectedModel.name) : messages.modelLabel}
            disabledReason={disabledReason}
          >
            {iconFor(selectedModel) ? (
              <span className="fa-ai-model-pill-icon" aria-hidden>
                {iconFor(selectedModel)}
              </span>
            ) : null}
            <span className="fa-ai-model-pill-name">{triggerLabel}</span>
            {activeEffort ? (
              <>
                {" "}
                <span className="fa-ai-model-pill-effort">{activeEffort.label}</span>
              </>
            ) : null}
          </Button>
        }
      />
      <Popover.Popup
        side="top"
        align={align}
        className="fa-ai-picker fa-ai-model-picker"
        data-has-rail={showRail ? "" : undefined}
        data-has-side={effortModel?.efforts?.length ? "" : undefined}
      >
        <div className="fa-ai-picker-body">
          {showRail ? (
            <div
              className="fa-ai-picker-rail"
              role="tablist"
              aria-orientation="vertical"
              aria-label={messages.providers}
            >
              {hasFavorites ? (
                <Tooltip content={messages.favorites}>
                  <button
                    type="button"
                    role="tab"
                    className="fa-ai-picker-rail-btn"
                    aria-selected={rail === FAVORITES_TAB && !query}
                    aria-label={messages.favorites}
                    data-active={rail === FAVORITES_TAB && !query ? "" : undefined}
                    onClick={() => {
                      setQuery("")
                      setRail(FAVORITES_TAB)
                      searchRef.current?.focus({ preventScroll: true })
                    }}
                  >
                    <IconStar />
                  </button>
                </Tooltip>
              ) : null}
              {providers.length > 1 ? (
                <Tooltip content={messages.allProviders}>
                  <button
                    type="button"
                    role="tab"
                    className="fa-ai-picker-rail-btn"
                    aria-selected={rail === ALL_TAB && !query}
                    aria-label={messages.allProviders}
                    data-active={rail === ALL_TAB && !query ? "" : undefined}
                    onClick={() => {
                      setQuery("")
                      setRail(ALL_TAB)
                      searchRef.current?.focus({ preventScroll: true })
                    }}
                  >
                    <IconSparkle />
                  </button>
                </Tooltip>
              ) : null}
              {providers.map((provider) => {
                const active = rail === provider.id && !query
                return (
                  <Tooltip key={provider.id} content={provider.label}>
                    <button
                      type="button"
                      role="tab"
                      className="fa-ai-picker-rail-btn"
                      aria-selected={active}
                      aria-label={provider.label}
                      data-active={active ? "" : undefined}
                      onClick={() => {
                        setQuery("")
                        setRail(provider.id)
                        searchRef.current?.focus({ preventScroll: true })
                      }}
                    >
                      {provider.icon ?? <span className="fa-ai-picker-rail-mono">{provider.label.slice(0, 1)}</span>}
                    </button>
                  </Tooltip>
                )
              })}
            </div>
          ) : null}

          <div className="fa-ai-picker-main">
            <div className="fa-ai-picker-search">
              <IconSearch className="fa-ai-picker-search-icon" aria-hidden />
              <input
                ref={searchRef}
                type="search"
                className="fa-ai-picker-search-input"
                value={query}
                placeholder={messages.searchModels}
                aria-label={messages.searchModels}
                aria-controls={listId}
                aria-activedescendant={filtered[activeIndex] ? `${listId}-${activeIndex}` : undefined}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setActiveIndex(0)
                }}
                onKeyDown={onSearchKeyDown}
              />
            </div>

            {filtered.length ? (
              <div
                id={listId}
                role="listbox"
                aria-label={messages.models}
                className="fa-ai-picker-list"
              >
                {filtered.map((item, index) => {
                  const isSelected = item.id === selectedModel?.id
                  const isHighlighted = index === activeIndex
                  const itemDisabled = isModelOptionDisabled(item)
                  const itemIcon = iconFor(item)
                  const row = (
                    <div
                      key={item.id}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={itemDisabled || undefined}
                      aria-description={item.disabledReason || undefined}
                      data-selected={isSelected ? "" : undefined}
                      data-highlighted={isHighlighted ? "" : undefined}
                      data-disabled={itemDisabled ? "" : undefined}
                      className="fa-item fa-ai-picker-row"
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseDown={(event) => {
                        if ((event.target as HTMLElement).closest(".fa-ai-picker-star")) return
                        event.preventDefault()
                      }}
                      onClick={(event) => {
                        if ((event.target as HTMLElement).closest(".fa-ai-picker-star")) return
                        selectModel(item)
                      }}
                    >
                      {itemIcon ? (
                        <span className="fa-ai-picker-row-icon" aria-hidden>
                          {itemIcon}
                        </span>
                      ) : null}
                      <TruncatedText className="fa-item-label fa-ai-picker-row-name">
                        {item.name}
                      </TruncatedText>
                      {item.badge ? (
                        <span className="fa-ai-picker-row-badge">{item.badge}</span>
                      ) : null}
                      {isSelected ? (
                        <IconCheck className="fa-ai-picker-row-check" aria-hidden />
                      ) : null}
                      <span className="fa-ai-picker-row-trail">
                        {onToggleFavorite ? (
                          <button
                            type="button"
                            className="fa-ai-picker-star"
                            data-starred={item.favorite ? "" : undefined}
                            aria-label={
                              item.favorite
                                ? messages.unfavoriteModel(item.name)
                                : messages.favoriteModel(item.name)
                            }
                            aria-pressed={Boolean(item.favorite)}
                            onClick={(event) => {
                              event.stopPropagation()
                              onToggleFavorite(item.id)
                            }}
                          >
                            <IconStar />
                          </button>
                        ) : null}
                        {item.shortcut ? <Kbd keys={item.shortcut} size="sm" /> : null}
                      </span>
                    </div>
                  )
                  return item.disabledReason ? (
                    <Tooltip key={item.id} content={item.disabledReason}>
                      {row}
                    </Tooltip>
                  ) : (
                    row
                  )
                })}
              </div>
            ) : (
              <div className="fa-ai-options-empty">{messages.noModelsMatch}</div>
            )}
          </div>

          {effortModel?.efforts?.length ? (
            <div
              className="fa-ai-picker-side"
              role="radiogroup"
              aria-label={effortModel.effortLabel ?? messages.thinkingLevel}
            >
              <div className="fa-ai-picker-side-head">
                <span className="fa-ai-picker-side-title">
                  {effortModel.effortLabel ?? messages.thinkingLevel}
                </span>
                <TruncatedText className="fa-ai-picker-side-sub">
                  {effortModel.shortName ?? effortModel.name}
                </TruncatedText>
              </div>
              <div className="fa-ai-picker-side-list">
                {effortModel.efforts.map((option) => {
                  const checked = option.id === activeEffortId
                  const effortDisabled = isEffortOptionDisabled(option)
                  const radio = (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      aria-disabled={effortDisabled || undefined}
                      aria-description={option.disabledReason || undefined}
                      data-selected={checked ? "" : undefined}
                      data-disabled={effortDisabled ? "" : undefined}
                      className="fa-item fa-ai-picker-effort-row"
                      onClick={() => {
                        if (effortDisabled) return
                        if (effortModel.id !== selectedModel?.id) {
                          onValueChange(effortModel.id, option.id)
                        } else {
                          onEffortChange?.(option.id)
                        }
                      }}
                    >
                      <span className="fa-ai-picker-effort-text">
                        <span className="fa-item-label">{option.label}</span>
                        {option.description ? (
                          <span className="fa-ai-picker-effort-desc">{option.description}</span>
                        ) : null}
                      </span>
                      {checked ? <IconCheck className="fa-ai-picker-row-check" aria-hidden /> : null}
                    </button>
                  )
                  return option.disabledReason ? (
                    <Tooltip key={option.id} content={option.disabledReason}>
                      {radio}
                    </Tooltip>
                  ) : (
                    radio
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>

        {hasFooter ? (
          <div className="fa-ai-picker-footer">
            {onOpenSettings ? (
              <Button
                variant="ghost"
                size="sm"
                icon={<IconSettings />}
                onClick={() => {
                  setOpen(false)
                  onOpenSettings()
                }}
              >
                {messages.aiSettings}
              </Button>
            ) : (
              <span />
            )}
            {accessModes.length > 0 && currentAccessMode ? (
              <Menu.Root>
                <Menu.Trigger
                  render={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="fa-ai-picker-mode-trigger"
                      data-tone={currentAccessMode.tone}
                      icon={currentAccessMode.icon}
                      iconEnd={<IconChevronUp />}
                      aria-label={messages.accessMode}
                    >
                      {currentAccessMode.label}
                    </Button>
                  }
                />
                <Menu.Popup side="top" align="end">
                  {accessModes.map((modeOption) => (
                    <Menu.Item
                      key={modeOption.id}
                      icon={modeOption.icon}
                      detail={modeOption.description}
                      trail={
                        modeOption.id === currentAccessMode.id ? (
                          <IconCheck className="fa-ai-picker-row-check" aria-hidden />
                        ) : undefined
                      }
                      onClick={() => onAccessModeChange?.(modeOption.id)}
                    >
                      {modeOption.label}
                    </Menu.Item>
                  ))}
                </Menu.Popup>
              </Menu.Root>
            ) : null}
          </div>
        ) : null}
      </Popover.Popup>
    </BasePopover.Root>
  )
}

/** Compact read-only model trigger chevron export for Composer's read-only fallback. */
export { IconChevronDown }
