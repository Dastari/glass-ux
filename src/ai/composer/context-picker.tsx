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
  IconClose,
  IconLayers,
  IconSearch,
} from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { numberFormat } from "../../lib/locale/intl.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { CountBadge } from "../../ui/badge/index.js"
import { Button } from "../../ui/button/index.js"
import { Popover } from "../../ui/popover/index.js"
import { Tooltip } from "../../ui/tooltip/index.js"
import { TruncatedText } from "../../ui/truncated-text/index.js"
import { kindSpec } from "../entities.js"
import { EntityGlyph, useEntityResolver } from "../entity-chip/index.js"
import { aiMessages } from "../messages.js"
import type { EntityKind, EntityRef } from "../types.js"
import { composerMessages } from "./messages.js"

/** One category tab shown on the context picker's left rail. */
export interface ComposerContextGroup {
  /** Entity kind key (matches `EntityRef.kind`). */
  kind: EntityKind
  label: string
  icon?: ReactNode
}

export interface ComposerContextPickerProps {
  /** Entities currently attached to the conversation. */
  context: EntityRef[]
  /** Called with the updated context list when an entity is added, removed or cleared. */
  onContextChange: (context: EntityRef[]) => void
  /** Optional explicit category tabs for the left rail. Defaults to registered `EntityResolver.kinds` when 2+ kinds exist. */
  groups?: ComposerContextGroup[]
  /** Optional custom search provider (sync or async). Falls back to `EntityResolver.search`. */
  onSearch?: (query: string, kind?: EntityKind) => EntityRef[] | Promise<EntityRef[]>
  /** Disables opening the picker while keeping its name and reason. */
  disabledReason?: string
  /** Alignment of the popover relative to the trigger. @defaultValue "start" */
  align?: "start" | "center" | "end"
  className?: string
}

const ALL_KINDS = "__all__"

const entityKey = (entity: EntityRef) => `${entity.kind}:${entity.id}`

/**
 * Multi-category searchable context picker for AI composers. Displays an optional entity-kind
 * rail, an auto-focused search box, checkable rows for adding and removing conversation context,
 * and a footer showing the active count with a one-click clear action.
 */
export function ComposerContextPicker({
  context,
  onContextChange,
  groups: groupsProp,
  onSearch,
  disabledReason,
  align = "start",
  className,
}: ComposerContextPickerProps) {
  const messages = useMessages(composerMessages)
  const entityMessages = useMessages(aiMessages)
  const locale = useLocale()
  const resolver = useEntityResolver()
  const listId = useId()
  const searchRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [activeKind, setActiveKind] = useState<string>(ALL_KINDS)
  const [activeIndex, setActiveIndex] = useState(0)
  const [results, setResults] = useState<EntityRef[]>([])

  const groups = useMemo<ComposerContextGroup[]>(() => {
    if (groupsProp) return groupsProp
    return Object.entries(resolver.kinds).map(([kind, spec]) => {
      const Icon = spec.icon
      return {
        kind,
        label: spec.plural ?? spec.noun,
        icon: <Icon />,
      }
    })
  }, [groupsProp, resolver.kinds])

  const showRail = groups.length > 1

  const selectedKeys = useMemo(
    () => new Set(context.map(entityKey)),
    [context],
  )

  useEffect(() => {
    if (!open) return
    setQuery("")
    setActiveKind(ALL_KINDS)
    setActiveIndex(0)
    const frame = requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [open])

  // Query sync or async search source whenever the popover is open and query/kind changes.
  useEffect(() => {
    if (!open) return
    let cancelled = false
    const kindFilter = activeKind === ALL_KINDS ? undefined : activeKind
    const run = async () => {
      let found: EntityRef[] = []
      if (onSearch) {
        found = await onSearch(query, kindFilter)
      } else if (resolver.search) {
        found = resolver.search(query)
      }
      if (cancelled) return
      if (kindFilter) found = found.filter((entity) => entity.kind === kindFilter)
      setResults(found)
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [open, query, activeKind, onSearch, resolver])

  const filteredAttached = useMemo(() => {
    const q = query.trim().toLowerCase()
    return context.filter((entity) => {
      if (activeKind !== ALL_KINDS && entity.kind !== activeKind) return false
      if (!q) return true
      return (
        entity.label.toLowerCase().includes(q) ||
        entity.id.toLowerCase().includes(q) ||
        (entity.meta?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [context, query, activeKind])

  const suggestions = useMemo(
    () => results.filter((entity) => !selectedKeys.has(entityKey(entity))),
    [results, selectedKeys],
  )

  const combined = useMemo(
    () => [...filteredAttached, ...suggestions],
    [filteredAttached, suggestions],
  )

  useEffect(() => {
    setActiveIndex((current) => (combined.length ? Math.min(current, combined.length - 1) : 0))
  }, [combined.length])

  const toggleEntity = (entity: EntityRef) => {
    const key = entityKey(entity)
    if (selectedKeys.has(key)) {
      onContextChange(context.filter((item) => entityKey(item) !== key))
    } else {
      onContextChange([...context, entity])
    }
  }

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || !combined.length) return
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActiveIndex((current) => (current + 1) % combined.length)
      return
    }
    if (event.key === "ArrowUp") {
      event.preventDefault()
      setActiveIndex((current) => (current - 1 + combined.length) % combined.length)
      return
    }
    if (event.key === "Enter") {
      const target = combined[activeIndex]
      if (target) {
        event.preventDefault()
        toggleEntity(target)
      }
    }
  }

  const canSearch = Boolean(onSearch || resolver.search)

  return (
    <BasePopover.Root open={open} onOpenChange={setOpen}>
      <BasePopover.Trigger
        render={
          <Button
            variant="ghost"
            size="sm"
            icon={<IconLayers />}
            iconEnd={<IconChevronDown />}
            className={cx("fa-ai-composer-tool fa-ai-composer-context-trigger", className)}
            aria-label={
              context.length > 0
                ? `${messages.context} ${numberFormat(locale).format(context.length)}`
                : messages.context
            }
            tooltip={messages.context}
            disabledReason={disabledReason}
          >
            <span className="fa-ai-composer-tool-label">{messages.context}</span>
            {context.length > 0 ? (
              <>
                {" "}
                <CountBadge value={context.length} className="fa-ai-composer-context-count" />
              </>
            ) : null}
          </Button>
        }
      />
      <Popover.Popup
        side="top"
        align={align}
        className="fa-ai-picker fa-ai-context-picker"
        data-has-rail={showRail ? "" : undefined}
      >
        <div className="fa-ai-picker-body">
          {showRail ? (
            <div
              className="fa-ai-picker-rail"
              role="tablist"
              aria-orientation="vertical"
              aria-label={messages.contextCategories}
            >
              <Tooltip content={messages.allCategories}>
                <button
                  type="button"
                  role="tab"
                  className="fa-ai-picker-rail-btn"
                  aria-selected={activeKind === ALL_KINDS}
                  aria-label={messages.allCategories}
                  data-active={activeKind === ALL_KINDS ? "" : undefined}
                  onClick={() => {
                    setActiveKind(ALL_KINDS)
                    searchRef.current?.focus({ preventScroll: true })
                  }}
                >
                  <IconLayers />
                </button>
              </Tooltip>
              {groups.map((group) => {
                const active = activeKind === group.kind
                return (
                  <Tooltip key={group.kind} content={group.label}>
                    <button
                      type="button"
                      role="tab"
                      className="fa-ai-picker-rail-btn"
                      aria-selected={active}
                      aria-label={group.label}
                      data-active={active ? "" : undefined}
                      onClick={() => {
                        setActiveKind(group.kind)
                        searchRef.current?.focus({ preventScroll: true })
                      }}
                    >
                      {group.icon ?? (
                        <span className="fa-ai-picker-rail-mono">
                          {group.label.slice(0, 1)}
                        </span>
                      )}
                    </button>
                  </Tooltip>
                )
              })}
            </div>
          ) : null}

          <div className="fa-ai-picker-main">
            {canSearch ? (
              <div className="fa-ai-picker-search">
                <IconSearch className="fa-ai-picker-search-icon" aria-hidden />
                <input
                  ref={searchRef}
                  type="search"
                  className="fa-ai-picker-search-input"
                  value={query}
                  placeholder={messages.searchContext}
                  aria-label={messages.searchEntities}
                  aria-controls={listId}
                  aria-activedescendant={combined[activeIndex] ? `${listId}-${activeIndex}` : undefined}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    setActiveIndex(0)
                  }}
                  onKeyDown={onSearchKeyDown}
                />
              </div>
            ) : (
              <div className="fa-ai-context-head">
                <span className="fa-overline">{messages.inThisConversation}</span>
              </div>
            )}

            {combined.length ? (
              <div
                id={listId}
                role="listbox"
                aria-multiselectable="true"
                aria-label={messages.context}
                className="fa-ai-picker-list"
              >
                {filteredAttached.length > 0 ? (
                  <div className="fa-ai-picker-group-label">{messages.attachedContext}</div>
                ) : null}
                {filteredAttached.map((entity, index) => {
                  const spec = kindSpec(resolver.kinds, entity.kind, entityMessages)
                  return (
                    <div
                      key={entityKey(entity)}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected="true"
                      data-selected=""
                      data-highlighted={index === activeIndex ? "" : undefined}
                      className="fa-item fa-ai-picker-row"
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => toggleEntity(entity)}
                    >
                      <EntityGlyph entity={entity} className="fa-ai-option-glyph" />
                      <span className="fa-ai-picker-row-copy">
                        <TruncatedText className="fa-item-label fa-ai-picker-row-name">
                          {entity.label}
                        </TruncatedText>
                        {entity.meta ? (
                          <TruncatedText className="fa-ai-picker-row-meta">
                            {entity.meta}
                          </TruncatedText>
                        ) : null}
                      </span>
                      <span className="fa-item-trail">{spec.noun}</span>
                      <IconCheck className="fa-ai-picker-row-check" aria-hidden />
                    </div>
                  )
                })}

                {suggestions.length > 0 && filteredAttached.length > 0 ? (
                  <div className="fa-ai-picker-group-label">{messages.suggestedContext}</div>
                ) : null}
                {suggestions.map((entity, offset) => {
                  const index = filteredAttached.length + offset
                  const spec = kindSpec(resolver.kinds, entity.kind, entityMessages)
                  return (
                    <div
                      key={entityKey(entity)}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected="false"
                      data-highlighted={index === activeIndex ? "" : undefined}
                      className="fa-item fa-ai-picker-row"
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => toggleEntity(entity)}
                    >
                      <EntityGlyph entity={entity} className="fa-ai-option-glyph" />
                      <span className="fa-ai-picker-row-copy">
                        <TruncatedText className="fa-item-label fa-ai-picker-row-name">
                          {entity.label}
                        </TruncatedText>
                        {entity.meta ? (
                          <TruncatedText className="fa-ai-picker-row-meta">
                            {entity.meta}
                          </TruncatedText>
                        ) : null}
                      </span>
                      <span className="fa-item-trail">{spec.noun}</span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="fa-ai-options-empty">
                {query.trim() ? messages.nothingMatches(query.trim()) : messages.workspaceScope}
              </p>
            )}
          </div>
        </div>

        <div className="fa-ai-picker-footer">
          <span className="fa-ai-picker-footer-summary">
            {context.length > 0
              ? messages.attachedCount(numberFormat(locale).format(context.length))
              : messages.workspaceScope}
          </span>
          {context.length > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              icon={<IconClose />}
              onClick={() => onContextChange([])}
            >
              {messages.clearContext}
            </Button>
          ) : null}
        </div>
      </Popover.Popup>
    </BasePopover.Root>
  )
}
