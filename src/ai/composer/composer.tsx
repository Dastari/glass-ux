import { Popover as BasePopover } from "@base-ui/react/popover"
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type ClipboardEvent,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react"
import {
  IconArrowUp,
  IconAttach,
  IconChevronDown,
  IconClose,
  IconMic,
  IconSettings,
  IconStop,
  IconUpload,
  IconWarning,
} from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { Button } from "../../ui/button/index.js"
import { OptionRow } from "../../ui/combobox/index.js"
import { FactList } from "../../ui/fact-list/index.js"
import { formatBytes, matchesAccept } from "../../ui/file-drop/index.js"
import type { IconComponent } from "../../ui/icon/index.js"
import { Popover } from "../../ui/popover/index.js"
import { ProgressRing } from "../../ui/progress/index.js"
import { Tooltip } from "../../ui/tooltip/index.js"
import { TruncatedText } from "../../ui/truncated-text/index.js"
import { TypeaheadOption, TypeaheadPopup, useTypeahead } from "../../ui/typeahead/index.js"
import { EntityOptionList } from "../asks/index.js"
import { EntityChip, useEntityResolver } from "../entity-chip/index.js"
import { FileGlyph } from "../results/index.js"
import { useCardMaterial } from "../surface/index.js"
import type { AiAttachment, EntityKind, EntityRef, RunState } from "../types.js"
import { ComposerContextPicker, type ComposerContextGroup } from "./context-picker.js"
import { composerMessages } from "./messages.js"
import {
  ComposerModelPicker,
  isModelOptionDisabled,
  matchesModelShortcut,
  type ComposerAccessMode,
  type ComposerModelOption,
  type ComposerModelProvider,
} from "./model-picker.js"

export interface SlashCommand {
  /** Typed after the slash: "summarise". */
  id: string
  /** What it does, one line: "Summarise this conversation". */
  description: string
  icon?: IconComponent
  /** Text placed in the composer when chosen (default: "/id "). */
  insert?: string
}

export interface ComposerModel {
  /** "gpt-5.6-terra". */
  name: string
  /** "OpenAI API", "Codex". */
  runtime?: string
  /** "Medium". */
  effort?: string
}

export interface ComposerProps {
  value?: string
  defaultValue?: string
  /** Called with the full text on every edit, pick from a menu, dictation and the clear after a send (`""`). Pair with `value` to control it. */
  onValueChange?: (value: string) => void
  /** Called with the trimmed text (may be `""` when sending attachments alone). Resolving clears the composer; rejecting keeps the draft, so report the failure in this callback. */
  onSend?: (text: string) => void | Promise<void>
  /** Called when the person stops a running response: the Stop button or Esc while `run` is `running` or `stopping` and no menu is open. */
  onStop?: () => void
  /** ↑ in an empty composer edits the last prompt. */
  onEditLast?: () => void
  /** Operation invoked by the component. */
  run?: RunState
  placeholder?: string
  /** Rows shown when empty (the landing composer uses 2). */
  minRows?: number
  /** Rows before the composer scrolls. */
  maxRows?: number
  /** The conversation's scope and references, as chips above the text. */
  context?: EntityRef[]
  /** Called with the whole new context list when an entity is added (an @-mention or the Context picker) or removed. Supplying it shows the Context picker and removable chips; pair with `context`. */
  onContextChange?: (context: EntityRef[]) => void
  /** Optional explicit category tabs for the context picker's left rail. Defaults to registered `EntityResolver.kinds`. */
  contextGroups?: ComposerContextGroup[]
  /** Optional custom search provider (sync or async) for the context picker. Falls back to `EntityResolver.search`. */
  onSearchContext?: (query: string, kind?: EntityKind) => EntityRef[] | Promise<EntityRef[]>
  /** The workspace's read-only model summary (used when `models` is not supplied). */
  model?: ComposerModel
  /** Selectable models for the interactive multi-pane model & thinking-level picker. */
  models?: ComposerModelOption[]
  /** Optional provider groups shown on the model picker's left rail. */
  modelProviders?: ComposerModelProvider[]
  /** Selected model id (controlled) when using `models`. */
  selectedModel?: string
  /** Called when the person selects a model (and optionally its reasoning effort). */
  onModelChange?: (modelId: string, effortId?: string) => void
  /** Selected reasoning / thinking effort id for the active model. */
  selectedEffort?: string
  /** Called when the person changes the active model's reasoning / thinking effort. */
  onEffortChange?: (effortId: string) => void
  /** Called when the person stars or unstars a model in Favorites. */
  onToggleFavoriteModel?: (modelId: string) => void
  /** Execution / permission modes shown in the model picker's footer (e.g. "Full access", "Plan"). */
  accessModes?: ComposerAccessMode[]
  /** Currently active access mode id. */
  accessMode?: string
  /** Called when the person changes the access mode. */
  onAccessModeChange?: (modeId: string) => void
  /** Called from the AI settings button in the model popover; the button is shown only when this is supplied. */
  onOpenSettings?: () => void
  /** Attachments selected for the message. */
  attachments?: AiAttachment[]
  /** Called with the files chosen in the file picker, pasted from the clipboard or dropped on the composer (filtered by `accept`). Supplying it shows the Attach button and enables paste/drop. */
  onAttach?: (files: File[]) => void
  /** Called with the attachment `id` when the person removes its chip or thumbnail; the remove button is shown only when this is supplied. */
  onRemoveAttachment?: (id: string) => void
  /** Called when the person clicks an attachment thumbnail or chip to preview it. */
  onPreviewAttachment?: (attachment: AiAttachment) => void
  /** How attachments render above the text: `"auto"` (default) shows square thumbnail cards for image previews and chips for files; `"card"` or `"chip"` forces one form. */
  attachmentLayout?: "auto" | "card" | "chip"
  /** Accepted file types for Attach, paste and drag-and-drop (same syntax as `<input accept>`). */
  accept?: string
  /** Available slash commands and their typed arguments. */
  commands?: SlashCommand[]
  /** Extra controls placed at the leading end of the toolbar, after Context. */
  toolbarStart?: ReactNode
  /** Extra controls placed on the trailing side of the toolbar, before the model picker and dictation. */
  toolbarEnd?: ReactNode
  /** Why nothing can be sent (budget used, provider unavailable). Keeps the box, disables it. */
  disabledReason?: string
  /**
   * Why the model picker is disabled, independent of `disabledReason` (e.g. a conversation whose
   * model is locked on the server while sending stays enabled). Defaults to `disabledReason` when
   * omitted; pass `null` or `""` to keep model selection interactive while `disabledReason` is set.
   */
  modelDisabledReason?: string | null
  /** Gallery: show the dictation state with this input level (0–1). */
  dictationPreview?: number
  /** Focus the text on mount. */
  autoFocus?: boolean
  /** md: conversations and panes · lg: the landing hero (bigger send circle). */
  size?: "md" | "lg"
  /** The conversation's status line (AiStatusStrip), the last row inside the composer. */
  status?: ReactNode
  className?: string
  /** Accessible name when a visible label does not name the control. */
  "aria-label"?: string
}

type Menu =
  | { type: "slash"; query: string }
  | { type: "mention"; query: string; start: number }
  | null

/** Find a slash command or @-mention being typed at the caret. */
function menuAt(text: string, caret: number): Menu {
  const before = text.slice(0, caret)
  const slash = before.match(/^\/([\w-]*)$/)
  if (slash) return { type: "slash", query: slash[1]! }
  const mention = before.match(/(^|\s)@([\w.-]{0,40})$/)
  if (mention)
    return {
      type: "mention",
      query: mention[2]!,
      start: caret - mention[2]!.length - 1,
    }
  return null
}

function filterAcceptedFiles(files: File[], accept: string | undefined): File[] {
  if (!accept) return files
  return files.filter((file) => matchesAccept(file, accept))
}

function hasFileTransfer(event: DragEvent): boolean {
  return [...event.dataTransfer.types].includes("Files")
}

/* ── Dictation ────────────────────────────────────────────────────────────── */

type Recognition = {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  onresult:
    | ((event: {
        results: ArrayLike<
          ArrayLike<{ transcript: string }> & { isFinal: boolean }
        >
      }) => void)
    | null
  onend: (() => void) | null
}

const noSubscription = () => () => {}
const microphoneAvailable = () => Boolean(navigator.mediaDevices?.getUserMedia)
const notOnServer = () => false

function speechRecognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition
    webkitSpeechRecognition?: new () => Recognition
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/**
 * Microphone level and speech-to-text where the browser offers it. The level (0–1) is
 * written each frame to the meter element's own --_level (meterRef), never to React state,
 * so the composer does not re-render 60 times a second while dictating.
 */
function useDictation(onText: (text: string) => void) {
  const locale = useLocale()
  const [active, setActive] = useState(false)
  const meterRef = useRef<HTMLSpanElement | null>(null)
  const stopRef = useRef<(() => void) | null>(null)

  const stop = useCallback(() => {
    stopRef.current?.()
    stopRef.current = null
    setActive(false)
    meterRef.current?.style.setProperty("--_level", "0")
  }, [])

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const context = new AudioContext()
    const analyser = context.createAnalyser()
    analyser.fftSize = 256
    context.createMediaStreamSource(stream).connect(analyser)
    const data = new Uint8Array(analyser.frequencyBinCount)
    let frame = 0
    const tick = () => {
      analyser.getByteTimeDomainData(data)
      let peak = 0
      for (const value of data)
        peak = Math.max(peak, Math.abs(value - 128) / 128)
      meterRef.current?.style.setProperty("--_level", Math.min(1, peak * 2.2).toFixed(2))
      frame = requestAnimationFrame(tick)
    }
    tick()
    const Speech = speechRecognition()
    let recognition: Recognition | null = null
    if (Speech) {
      recognition = new Speech()
      recognition.continuous = true
      recognition.interimResults = false
      recognition.lang = locale
      recognition.onresult = (event) => {
        const last = event.results[event.results.length - 1]
        if (last?.isFinal && last[0]) onText(last[0].transcript)
      }
      recognition.onend = () => stopRef.current?.()
      recognition.start()
    }
    stopRef.current = () => {
      cancelAnimationFrame(frame)
      recognition?.stop()
      stream.getTracks().forEach((track) => track.stop())
      void context.close()
    }
    setActive(true)
  }, [onText, locale])

  useEffect(() => () => stopRef.current?.(), [])
  // False on the server and during hydration, the real answer after: no hydration mismatch.
  const supported = useSyncExternalStore(
    noSubscription,
    microphoneAvailable,
    notOnServer,
  )
  return { active, meterRef, start, stop, supported }
}

/**
 * Five bars that follow the microphone level (a level readout, not decoration). A live
 * level is written to the element by useDictation; `level` fixes it (gallery preview).
 */
function LevelMeter({ level, meterRef }: { level?: number; meterRef?: RefObject<HTMLSpanElement | null> }) {
  return (
    <span
      ref={meterRef}
      className="fa-ai-level"
      aria-hidden
      style={level === undefined ? undefined : ({ "--_level": level.toFixed(2) } as CSSProperties)}
    >
      {[0.55, 0.85, 1, 0.75, 0.5].map((weight, index) => (
        <span key={index} style={{ "--_w": weight } as CSSProperties} />
      ))}
    </span>
  )
}

/* ── Menus ────────────────────────────────────────────────────────────────── */

function CommandList({
  id,
  commands,
  active,
  onPick,
  onActive,
}: {
  id: string
  /** Available slash commands and their typed arguments. */
  commands: SlashCommand[]
  /** Marks the current destination or active choice. */
  active: number
  /** Called with the command the person clicks or presses Enter or Space on. */
  onPick: (command: SlashCommand) => void
  /** Called with the zero-based index of the row under the pointer. Pair with `active` to move the highlight. */
  onActive: (index: number) => void
}) {
  const messages = useMessages(composerMessages)

  if (!commands.length)
    return <div className="fa-ai-options-empty">{messages.noCommandsMatch}</div>
  return (
    <div id={id} role="listbox" className="fa-ai-options" aria-label={messages.commands}>
      {commands.map((command, index) => {
        const Icon = command.icon
        return (
          <TypeaheadOption
            key={command.id}
            listId={id}
            index={index}
            active={index === active}
            className="fa-item fa-ai-option"
            onPick={() => onPick(command)}
            onActive={onActive}
          >
            <OptionRow
              item={{
                value: command.id,
                label: `/${command.id}`,
                description: command.description,
                icon: Icon ? <Icon /> : undefined,
              }}
            />
          </TypeaheadOption>
        )
      })}
    </div>
  )
}

/* ── Attachments ──────────────────────────────────────────────────────────── */

export interface AttachmentChipProps {
  /** The attachment identifier, label, media type and availability. */
  attachment: AiAttachment
  /** Called when the remove button is pressed; without it the chip has no remove button. */
  onRemove?: () => void
  /** Called when the attachment preview is clicked. */
  onPreview?: () => void
  /** `"auto"` (default) shows a square thumbnail card for image previews and a compact chip for files. */
  layout?: "auto" | "card" | "chip"
}

/** An attachment in the composer: square thumbnail card for image previews, or compact chip with type glyph, name, size/progress and remove. */
export function AttachmentChip({
  attachment,
  onRemove,
  onPreview,
  layout = "auto",
}: AttachmentChipProps) {
  const messages = useMessages(composerMessages)
  const locale = useLocale()

  const uploading =
    attachment.state === "uploading" || attachment.state === "scanning"
  const rejected = attachment.state === "rejected"
  const isImageCard =
    layout === "card" ||
    (layout === "auto" &&
      Boolean(attachment.previewUrl) &&
      (!attachment.mime || attachment.mime.startsWith("image/")))

  const metaText = rejected
    ? (attachment.reason ?? messages.rejected)
    : attachment.state === "scanning"
      ? messages.scanning
      : uploading
        ? messages.uploading(Math.round((attachment.progress ?? 0) * 100))
        : formatBytes(attachment.size, locale)

  if (isImageCard && attachment.previewUrl) {
    const face = (
      <>
        <img
          className="fa-ai-attachment-card-img"
          src={attachment.previewUrl}
          alt={onPreview ? "" : attachment.name}
        />
        {uploading ? (
          <span className="fa-ai-attachment-card-scrim">
            <ProgressRing
              value={
                attachment.state === "scanning"
                  ? 100
                  : Math.round((attachment.progress ?? 0) * 100)
              }
              size="sm"
              aria-label={messages.upload(attachment.name)}
            />
          </span>
        ) : null}
        {rejected ? (
          <span className="fa-ai-attachment-card-scrim" data-rejected="">
            <IconWarning className="fa-ai-attachment-warning" />
          </span>
        ) : null}
      </>
    )

    return (
      <span
        className="fa-ai-attachment-card"
        data-state={attachment.state}
      >
        <Tooltip content={`${attachment.name} · ${metaText}`}>
          {onPreview ? (
            <button
              type="button"
              className="fa-ai-attachment-card-body fa-ai-attachment-card-btn"
              aria-label={messages.previewAttachment(attachment.name)}
              onClick={onPreview}
            >
              {face}
            </button>
          ) : (
            <span className="fa-ai-attachment-card-body">{face}</span>
          )}
        </Tooltip>
        {onRemove ? (
          <button
            type="button"
            className="fa-ai-attachment-card-remove fa-pressable"
            aria-label={messages.remove(attachment.name)}
            onClick={onRemove}
          >
            <IconClose />
          </button>
        ) : null}
      </span>
    )
  }

  return (
    <span
      className="glass-control fa-ai-attachment"
      data-state={attachment.state}
    >
      {attachment.previewUrl ? (
        <img
          className="fa-ai-attachment-thumb"
          src={attachment.previewUrl}
          alt=""
        />
      ) : (
        <span className="fa-ai-attachment-icon" aria-hidden>
          <FileGlyph name={attachment.name} mime={attachment.mime} />
        </span>
      )}
      {onPreview ? (
        <button
          type="button"
          className="fa-ai-attachment-text fa-ai-attachment-preview-btn"
          aria-label={messages.previewAttachment(attachment.name)}
          onClick={onPreview}
        >
          <TruncatedText className="fa-ai-attachment-name" middle>
            {attachment.name}
          </TruncatedText>
          <span className="fa-ai-attachment-meta" data-numeric>
            {metaText}
          </span>
        </button>
      ) : (
        <span className="fa-ai-attachment-text">
          <TruncatedText className="fa-ai-attachment-name" middle>
            {attachment.name}
          </TruncatedText>
          <span className="fa-ai-attachment-meta" data-numeric>
            {metaText}
          </span>
        </span>
      )}
      {uploading ? (
        <ProgressRing
          value={
            attachment.state === "scanning"
              ? 100
              : Math.round((attachment.progress ?? 0) * 100)
          }
          size="sm"
          aria-label={messages.upload(attachment.name)}
        />
      ) : null}
      {rejected ? <IconWarning className="fa-ai-attachment-warning" /> : null}
      {onRemove ? (
        <Button
          variant="ghost"
          shape="circle"
          size="xs"
          type="button"
          className="fa-ai-chip-remove fa-pressable"
          aria-label={messages.remove(attachment.name)}
          onClick={onRemove}
        >
          <IconClose />
        </Button>
      ) : null}
    </span>
  )
}

/* ── Composer ─────────────────────────────────────────────────────────────── */

/**
 * Where the person writes. The text grows from one row to ten, then scrolls. Attachments
 * (image thumbnails and file chips) and context sit above it; paste and drag-and-drop attach
 * files straight into the box. The toolbar holds Attach, the multi-category Context picker,
 * either an interactive multi-pane Model & Thinking-level picker (`models` + `onModelChange`)
 * or the read-only workspace model summary (`model`), dictation, and the send circle (which
 * turns into Stop while a run is active).
 *
 * Material   the surface's (useCardMaterial): floating over a conversation it is
 *            glass-overlay, so the transcript scrolling behind it never shows through.
 *
 * Keys   Enter sends · Shift+Enter new line · ↑ in an empty composer edits the last prompt ·
 *        Esc stops the run or closes a menu · / opens commands · @ mentions an entity ·
 *        model shortcuts switch models directly.
 * Width  container-aware down to the docked pane: labels drop to icons, compact controls adapt.
 */
export function Composer({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSend,
  onStop,
  onEditLast,
  run = "idle",
  placeholder: placeholderProp,
  minRows = 1,
  maxRows = 10,
  context = [],
  onContextChange,
  contextGroups,
  onSearchContext,
  model,
  models,
  modelProviders,
  selectedModel,
  onModelChange,
  selectedEffort,
  onEffortChange,
  onToggleFavoriteModel,
  accessModes,
  accessMode,
  onAccessModeChange,
  onOpenSettings,
  attachments = [],
  onAttach,
  onRemoveAttachment,
  onPreviewAttachment,
  attachmentLayout = "auto",
  accept,
  commands = [],
  toolbarStart,
  toolbarEnd,
  disabledReason,
  modelDisabledReason,
  dictationPreview,
  autoFocus = false,
  size = "md",
  status,
  className,
  "aria-label": ariaLabelProp,
}: ComposerProps) {
  const messages = useMessages(composerMessages)
  const placeholder = placeholderProp ?? messages.askAssistant
  const ariaLabel = ariaLabelProp ?? messages.messageAssistant

  const id = useId()
  const resolver = useEntityResolver()
  const material = useCardMaterial()
  const rootRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const [inner, setInner] = useState(defaultValue)
  const value = valueProp ?? inner
  const [menu, setMenu] = useState<Menu>(null)
  const [dragging, setDragging] = useState(false)
  const disabled = Boolean(disabledReason)
  const effectiveModelDisabledReason =
    modelDisabledReason === undefined ? disabledReason : (modelDisabledReason || undefined)
  const busy = run === "running" || run === "stopping"
  const interactiveModelPicker = Boolean(models?.length && onModelChange)

  const setValue = useCallback(
    (next: string) => {
      if (valueProp === undefined) setInner(next)
      onValueChange?.(next)
    },
    [valueProp, onValueChange],
  )
  const dictation = useDictation((text) =>
    setValue(`${value}${value && !value.endsWith(" ") ? " " : ""}${text}`),
  )
  const listening = dictation.active || dictationPreview !== undefined

  // Grow with the text where field-sizing is missing: measured when the text changes.
  const fit = useCallback(() => {
    const element = textRef.current
    if (!element || CSS.supports("field-sizing", "content")) return
    element.style.height = "auto"
    element.style.height = `${element.scrollHeight}px`
  }, [])
  useLayoutEffect(fit, [fit])

  useEffect(() => {
    if (autoFocus) textRef.current?.focus({ preventScroll: true })
  }, [autoFocus])

  const filteredCommands =
    menu?.type === "slash"
      ? commands.filter((command) =>
          command.id.startsWith(menu.query.toLowerCase()),
        )
      : []
  const mentions =
    menu?.type === "mention" && resolver.search
      ? resolver.search(menu.query).slice(0, 6)
      : []
  const typeahead = useTypeahead<SlashCommand | EntityRef>({
    id: `${id}-menu`,
    open: Boolean(menu),
    query: menu?.query,
    items: menu?.type === "slash" ? filteredCommands : mentions,
    getId: (item) => ("kind" in item ? `${item.kind}:${item.id}` : item.id),
    multiline: true,
    onPick: (item) =>
      "kind" in item ? pickMention(item) : pickCommand(item),
    onClose: () => setMenu(null),
  })

  const addContext = (entity: EntityRef) => {
    if (
      context.some((item) => item.kind === entity.kind && item.id === entity.id)
    )
      return
    onContextChange?.([...context, entity])
  }

  const pickCommand = (command: SlashCommand) => {
    setValue(command.insert ?? `/${command.id} `)
    setMenu(null)
    textRef.current?.focus()
  }
  const pickMention = (entity: EntityRef) => {
    if (menu?.type !== "mention") return
    const caret = textRef.current?.selectionStart ?? value.length
    setValue(
      `${value.slice(0, menu.start)}@${entity.label} ${value.slice(caret)}`,
    )
    addContext(entity)
    setMenu(null)
    textRef.current?.focus()
  }

  const hasReadyAttachments = attachments.some(
    (item) =>
      item.state !== "uploading" &&
      item.state !== "scanning" &&
      item.state !== "rejected",
  )
  const canSend = (value.trim().length > 0 || hasReadyAttachments) && !disabled

  const send = async () => {
    const text = value.trim()
    if ((!text && !hasReadyAttachments) || disabled || run !== "idle") return
    try {
      await onSend?.(text)
    } catch {
      // The send failed: the draft stays for another try. The host reports the failure.
      return
    }
    setValue("")
    setMenu(null)
    requestAnimationFrame(fit)
  }

  const deliverFiles = (incoming: File[]) => {
    if (!onAttach || disabled || !incoming.length) return
    const accepted = filterAcceptedFiles(incoming, accept)
    if (accepted.length) onAttach(accepted)
  }

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onAttach || disabled) return
    const files: File[] = []
    if (event.clipboardData.files?.length) {
      files.push(...Array.from(event.clipboardData.files))
    } else if (event.clipboardData.items?.length) {
      for (const item of Array.from(event.clipboardData.items)) {
        if (item.kind === "file") {
          const file = item.getAsFile()
          if (file) files.push(file)
        }
      }
    }
    if (!files.length) return
    const accepted = filterAcceptedFiles(files, accept)
    if (!accepted.length) return
    const plainText = event.clipboardData.getData("text/plain")
    if (!plainText) event.preventDefault()
    onAttach(accepted)
  }

  const onDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!onAttach || disabled || !hasFileTransfer(event)) return
    event.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!onAttach || disabled || !hasFileTransfer(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = "copy"
  }

  const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!onAttach || disabled || !hasFileTransfer(event)) return
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!onAttach || disabled || !hasFileTransfer(event)) return
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    deliverFiles(Array.from(event.dataTransfer.files ?? []))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return
    if (models?.length && onModelChange && !effectiveModelDisabledReason) {
      for (const option of models) {
        if (!isModelOptionDisabled(option) && matchesModelShortcut(event, option.shortcut)) {
          event.preventDefault()
          const currentOk = option.efforts?.some((e) => e.id === selectedEffort && !e.disabled && !e.disabledReason)
          const defaultOk =
            option.defaultEffort &&
            option.efforts?.some((e) => e.id === option.defaultEffort && !e.disabled && !e.disabledReason)
          const nextEffort = currentOk
            ? selectedEffort
            : defaultOk
              ? option.defaultEffort
              : (option.efforts?.find((e) => !e.disabled && !e.disabledReason)?.id ?? option.defaultEffort ?? option.efforts?.[0]?.id)
          onModelChange(option.id, nextEffort)
          return
        }
      }
    }
    if (typeahead.onKeyDown(event)) return
    if (event.key === "Escape") {
      if (busy) {
        event.preventDefault()
        onStop?.()
      }
      return
    }
    if (event.key === "ArrowUp" && !value && onEditLast) {
      event.preventDefault()
      onEditLast()
      return
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      void send()
    }
  }

  const onChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.target.value
    setValue(next)
    fit()
    const found = menuAt(next, event.target.selectionStart ?? next.length)
    setMenu(
      found &&
        (found.type === "slash"
          ? commands.length > 0
          : Boolean(resolver.search))
        ? found
        : null,
    )
    typeahead.reset()
  }

  return (
    <div
      ref={rootRef}
      className={cx(material, "fa-ai-composer", className)}
      data-disabled={disabled ? "" : undefined}
      data-dragging={dragging ? "" : undefined}
      data-listening={listening ? "" : undefined}
      data-size={size}
      style={
        { "--_min-rows": minRows, "--_max-rows": maxRows } as CSSProperties
      }
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {dragging ? (
        <div className="fa-ai-composer-drop" aria-hidden>
          <IconUpload />
          <span>{messages.dropFilesToAttach}</span>
        </div>
      ) : null}
      {attachments.length || context.length ? (
        <div className="fa-ai-composer-chips">
          {attachments.map((attachment) => (
            <AttachmentChip
              key={attachment.id}
              attachment={attachment}
              layout={attachmentLayout}
              onPreview={
                onPreviewAttachment
                  ? () => onPreviewAttachment(attachment)
                  : undefined
              }
              onRemove={
                onRemoveAttachment
                  ? () => onRemoveAttachment(attachment.id)
                  : undefined
              }
            />
          ))}
          {context.map((entity) => (
            <EntityChip
              key={`${entity.kind}:${entity.id}`}
              entity={entity}
              size="sm"
              onRemove={
                onContextChange
                  ? () =>
                      onContextChange(context.filter((item) => item !== entity))
                  : undefined
              }
            />
          ))}
        </div>
      ) : null}
      <textarea
        ref={textRef}
        className="fa-ai-composer-input"
        value={value}
        rows={minRows}
        placeholder={listening ? messages.listening : placeholder}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={disabledReason ? `${id}-reason` : undefined}
        aria-haspopup="listbox"
        aria-controls={menu ? `${id}-menu` : undefined}
        aria-activedescendant={typeahead.activeDescendant}
        aria-autocomplete="list"
        onChange={onChange}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onBlur={() => setMenu(null)}
      />
      <div className="fa-ai-composer-bar">
        <div className="fa-ai-composer-tools">
          {onAttach ? (
            <>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept={accept}
                hidden
                onChange={(event) => {
                  deliverFiles(Array.from(event.target.files ?? []))
                  event.target.value = ""
                }}
              />
              <Button
                variant="ghost"
                size="sm"
                icon={<IconAttach />}
                className="fa-ai-composer-tool"
                aria-label={messages.attachFiles}
                tooltip={messages.attachFiles}
                disabledReason={disabledReason}
                onClick={() => fileRef.current?.click()}
              >
                <span className="fa-ai-composer-tool-label">{messages.attach}</span>
              </Button>
            </>
          ) : null}
          {!interactiveModelPicker && model ? (
            <BasePopover.Root>
              <BasePopover.Trigger
                render={
                  <Button
                    variant="ghost"
                    size="sm"
                    className="fa-ai-composer-tool fa-ai-composer-model"
                    iconEnd={<IconChevronDown />}
                    aria-label={messages.model(model.name)}
                    tooltip={messages.modelSummary(model.name)}
                  >
                    <span className="fa-ai-composer-tool-label">
                      {model.name}
                    </span>
                  </Button>
                }
              />
              <Popover.Popup
                side="top"
                align="start"
                className="fa-ai-model"
                size="sm"
              >
                <FactList
                  facts={[
                    {
                      label: messages.modelLabel,
                      value: <TruncatedText>{model.name}</TruncatedText>,
                    },
                    ...(model.effort
                      ? [{ label: messages.reasoning, value: model.effort }]
                      : []),
                    ...(model.runtime
                      ? [{ label: messages.runtime, value: model.runtime }]
                      : []),
                  ]}
                />
                <p className="fa-hint">{messages.workspaceModel}</p>
                {onOpenSettings ? (
                  <Button
                    size="sm"
                    icon={<IconSettings />}
                    block
                    onClick={onOpenSettings}
                  >
                    {messages.aiSettings}
                  </Button>
                ) : null}
              </Popover.Popup>
            </BasePopover.Root>
          ) : null}
          {onContextChange ? (
            <ComposerContextPicker
              context={context}
              onContextChange={onContextChange}
              groups={contextGroups}
              onSearch={onSearchContext}
              disabledReason={disabledReason}
            />
          ) : null}
          {toolbarStart}
          {disabledReason ? (
            <span className="fa-ai-composer-reason" id={`${id}-reason`}>
              <IconWarning />
              <span>{disabledReason}</span>
            </span>
          ) : null}
        </div>
        <div className="fa-ai-composer-send">
          {toolbarEnd}
          {interactiveModelPicker && models && onModelChange ? (
            <ComposerModelPicker
              models={models}
              providers={modelProviders}
              value={selectedModel ?? models.find((item) => item.name === model?.name)?.id}
              onValueChange={onModelChange}
              effort={selectedEffort}
              onEffortChange={onEffortChange}
              onToggleFavorite={onToggleFavoriteModel}
              accessModes={accessModes}
              accessMode={accessMode}
              onAccessModeChange={onAccessModeChange}
              onOpenSettings={onOpenSettings}
              disabledReason={effectiveModelDisabledReason}
            />
          ) : null}
          {listening ? (
            <LevelMeter level={dictationPreview} meterRef={dictation.meterRef} />
          ) : null}
          <Button
            variant={listening ? "soft" : "secondary"}
            shape="circle"
            size={size}
            icon={<IconMic />}
            className="fa-ai-composer-mic"
            aria-label={listening ? messages.stopDictation : messages.dictate}
            aria-pressed={listening}
            disabledReason={
              disabledReason ??
              (dictation.supported
                ? undefined
                : messages.dictationNeedsMicrophoneAccess)
            }
            onClick={() =>
              dictation.active
                ? dictation.stop()
                : void dictation.start().catch(() => {})
            }
          />
          {/* One button that swaps face and handler, so focus survives send ⇄ stop. */}
          <Button
            variant={busy ? "secondary" : "primary"}
            shape="circle"
            size={size}
            icon={busy ? <IconStop /> : <IconArrowUp />}
            className={busy ? "fa-ai-composer-stop" : "fa-ai-composer-submit"}
            aria-label={busy ? messages.stopResponse : messages.send}
            shortcut={busy ? "esc" : "enter"}
            status={
              run === (busy ? "stopping" : "sending") ? "pending" : undefined
            }
            disabledReason={
              busy
                ? undefined
                : (disabledReason ??
                  (canSend ? undefined : messages.typeAMessageFirst))
            }
            onClick={busy ? onStop : () => void send()}
          />
        </div>
      </div>
      {status ? <div className="fa-ai-composer-status">{status}</div> : null}
      <TypeaheadPopup
        anchor={rootRef}
        open={
          Boolean(menu) && (menu?.type === "slash" ? commands.length > 0 : true)
        }
        onClose={typeahead.close}
        label={menu?.type === "slash" ? messages.commands : messages.mention}
        side="top"
        className="fa-ai-menu"
      >
        {menu?.type === "slash" ? (
          <CommandList
            id={`${id}-menu`}
            commands={filteredCommands}
            active={typeahead.activeIndex}
            onPick={pickCommand}
            onActive={typeahead.setActiveIndex}
          />
        ) : menu?.type === "mention" ? (
          <>
            <div className="fa-popup-group-label">{messages.mention}</div>
            <EntityOptionList
              id={`${id}-menu`}
              query={menu.query}
              options={mentions}
              active={typeahead.activeIndex}
              selected={(entity) =>
                context.some(
                  (item) => item.kind === entity.kind && item.id === entity.id,
                )
              }
              onPick={pickMention}
              onActive={typeahead.setActiveIndex}
              empty={
                menu.query ? messages.nothingMatches(menu.query) : messages.typeAName
              }
            />
          </>
        ) : null}
      </TypeaheadPopup>
    </div>
  )
}
