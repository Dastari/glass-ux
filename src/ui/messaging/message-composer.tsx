import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentProps,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import {
  IconAlert,
  IconArrowUp,
  IconAttach,
  IconCheck,
  IconChevronDown,
  IconClose,
  IconEdit,
  IconPlus,
  IconReply,
  IconSmile,
} from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { useControllable } from "../../lib/use-controllable.js"
import { Button } from "../button/index.js"
import { formatBytes } from "../byte-size-field/bytes.js"
import { EmojiPopover } from "../emoji-picker/emoji-popover.js"
import { FileIcon } from "../file-icon/index.js"
import { Menu } from "../menu/index.js"
import { Tooltip } from "../tooltip/index.js"
import { messagingMessages } from "./messages.js"
import type {
  MessageComposerAttachment,
  MessageComposerDraft,
  MessageComposerMenuAction,
  MessageComposerNotice,
  MessageItem,
  MessageReplyRef,
  MessagingChannel,
} from "./types.js"

export interface MessageComposerProps extends Omit<ComponentProps<"div">, "children"> {
  /** Controlled text value. */
  value?: string
  /** Initial text value when uncontrolled. */
  defaultValue?: string
  /** Called whenever the draft text changes. */
  onValueChange?: (value: string) => void
  /** Called when the user submits the message (Enter or Send button). */
  onSend?: (draft: MessageComposerDraft) => void
  /** Active reply-to reference shown as a top banner inside the composer. */
  replyTo?: MessageReplyRef | null
  /** Called when the user dismisses the reply banner. */
  onCancelReply?: () => void
  /** Active message being edited; switches the composer into edit mode. */
  editing?: MessageItem | null
  /** Called when the user cancels editing. */
  onCancelEdit?: () => void
  /** Staged attachments shown above the input. */
  attachments?: readonly MessageComposerAttachment[]
  /** Called when files are selected, pasted or dropped. */
  onAttachFiles?: (files: readonly File[]) => void
  /** Called when a staged attachment is removed. */
  onRemoveAttachment?: (attachmentId: string) => void
  /** Accepted file MIME types or extensions for the file picker. */
  accept?: string
  /** Extra actions shown in the leading `+` menu (e.g. Templates, Location). */
  menuActions?: readonly MessageComposerMenuAction[]
  /** Show the emoji picker button inside the capsule. Default true. */
  showEmoji?: boolean
  /** Active channel shown in the composer footer (e.g. SMS · +61 400 555 014). */
  channel?: MessagingChannel
  /** Optional list of selectable channels; when > 1, the footer renders a channel switcher menu. */
  channels?: readonly MessagingChannel[]
  /** Called when the user switches the active channel. */
  onChannelChange?: (channelId: string) => void
  /** Optional inline notice shown inside the composer (e.g. provider disabled warning). */
  notice?: MessageComposerNotice | null
  /** Disable sending and explain why via Tooltip on the Send button. */
  disabledReason?: string
  /** Disable the entire composer input. */
  disabled?: boolean
  /** Input placeholder. Defaults to localized "Message". */
  placeholder?: string
  /** Optional character cap; shows a localized counter when set. */
  maxLength?: number
  /** Optional SMS segment length (e.g. 160); shows a localized character + segment counter when typing. */
  segmentLength?: number
  /** Optional custom footer content appended to the end of the footer bar. */
  footerEnd?: ReactNode
  /** Auto-focus the input when reply/edit activates. Default true. */
  autoFocusOnContext?: boolean
}

/**
 * Floating Liquid Glass iMessage-style capsule composer with auto-growing input
 * (no native resize grip), reply/edit banners, inline pre-send notice strip,
 * staged image/file attachments, paste & drag-drop, emoji insertion, `+` action menu,
 * channel indicator/switcher, and optional SMS segment counter.
 */
export function MessageComposer({
  value,
  defaultValue = "",
  onValueChange,
  onSend,
  replyTo,
  onCancelReply,
  editing,
  onCancelEdit,
  attachments = [],
  onAttachFiles,
  onRemoveAttachment,
  accept,
  menuActions = [],
  showEmoji = true,
  channel,
  channels,
  onChannelChange,
  notice,
  disabledReason,
  disabled = false,
  placeholder,
  maxLength,
  segmentLength,
  footerEnd,
  autoFocusOnContext = true,
  className,
  ...rest
}: MessageComposerProps) {
  const t = useMessages(messagingMessages)
  const locale = useLocale()
  const [text, setText] = useControllable(value, defaultValue, onValueChange)
  const [dragging, setDragging] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)

  const activeChannel = channel ?? channels?.[0]
  const canSend =
    !disabled &&
    !disabledReason &&
    (text.trim().length > 0 || attachments.length > 0)

  // Auto-size the textarea smoothly without a browser resize handle.
  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${el.scrollHeight}px`
  }, [text])

  useEffect(() => {
    if (!autoFocusOnContext) return
    if (replyTo || editing) {
      textareaRef.current?.focus()
    }
  }, [replyTo, editing, autoFocusOnContext])

  const submit = () => {
    if (!canSend) return
    const trimmed = text.trim()
    onSend?.({
      body: trimmed,
      attachments,
      replyTo: replyTo ?? null,
      editingId: editing?.id ?? null,
      channelId: activeChannel?.id,
    })
    if (value === undefined) setText("")
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
      return
    }
    if (event.key === "Escape") {
      if (editing && onCancelEdit) {
        event.preventDefault()
        onCancelEdit()
      } else if (replyTo && onCancelReply) {
        event.preventDefault()
        onCancelReply()
      }
    }
  }

  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current
    if (!el) {
      setText(`${text}${emoji}`)
      return
    }
    const start = el.selectionStart ?? text.length
    const end = el.selectionEnd ?? text.length
    const next = `${text.slice(0, start)}${emoji}${text.slice(end)}`
    setText(next)
    requestAnimationFrame(() => {
      el.focus()
      const caret = start + emoji.length
      el.setSelectionRange(caret, caret)
    })
  }

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onAttachFiles) return
    const files = Array.from(event.clipboardData.files)
    if (files.length > 0) {
      event.preventDefault()
      onAttachFiles(files)
    }
  }

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!onAttachFiles || !event.dataTransfer?.types.includes("Files")) return
    event.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!onAttachFiles || !event.dataTransfer?.types.includes("Files")) return
    event.preventDefault()
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!onAttachFiles) return
    event.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!onAttachFiles) return
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    const files = Array.from(event.dataTransfer.files)
    if (files.length > 0) onAttachFiles(files)
  }

  const counterText = (() => {
    if (segmentLength && text.length > 0) {
      const segments = Math.max(1, Math.ceil(text.length / segmentLength))
      return t.smsSegments({ count: text.length, segments }, locale)
    }
    if (maxLength && text.length > 0) {
      return t.characterCount({ count: text.length, max: maxLength }, locale)
    }
    return null
  })()

  const hasLeadingMenu = menuActions.length > 0
  const showLeadingPlus = Boolean(onAttachFiles || hasLeadingMenu)
  const hasFooter = Boolean(activeChannel || counterText || footerEnd)

  const sendButton = (
    <Button
      type="button"
      size="sm"
      variant="primary"
      shape="circle"
      icon={editing ? <IconCheck /> : <IconArrowUp />}
      aria-label={editing ? t.saveEditAction : t.sendAction}
      disabled={!canSend}
      className="fa-msg-send-btn"
      onClick={submit}
    />
  )

  return (
    <div
      {...rest}
      className={cx("fa-msg-composer-wrap", className)}
      data-dragging={dragging ? "" : undefined}
      role="region"
      aria-label={t.composerLabel}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="fa-msg-composer glass-overlay" data-disabled={disabled ? "" : undefined}>
        {notice ? (
          <div className="fa-msg-composer-notice" data-tone={notice.tone ?? "warning"} role="status">
            <IconAlert className="fa-msg-composer-notice-icon" aria-hidden />
            <span className="fa-msg-composer-notice-text">{notice.text}</span>
            {notice.action ? (
              <Button size="xs" variant="soft" onClick={notice.action.onClick}>
                {notice.action.label}
              </Button>
            ) : null}
          </div>
        ) : null}

        {replyTo ? (
          <div className="fa-msg-composer-banner" data-kind="reply">
            <span className="fa-msg-composer-banner-icon" aria-hidden="true">
              <IconReply />
            </span>
            <span className="fa-msg-composer-banner-body">
              <span className="fa-msg-composer-banner-title">{t.replyingTo(replyTo.senderName)}</span>
              <span className="fa-msg-composer-banner-snippet">
                {replyTo.snippet || replyTo.attachmentLabel || t.attachmentFallback}
              </span>
            </span>
            {onCancelReply ? (
              <Button
                size="xs"
                variant="ghost"
                shape="circle"
                icon={<IconClose />}
                aria-label={t.cancelBanner}
                onClick={onCancelReply}
              />
            ) : null}
          </div>
        ) : null}

        {editing ? (
          <div className="fa-msg-composer-banner" data-kind="edit">
            <span className="fa-msg-composer-banner-icon" aria-hidden="true">
              <IconEdit />
            </span>
            <span className="fa-msg-composer-banner-body">
              <span className="fa-msg-composer-banner-title">{t.editingMessage}</span>
              <span className="fa-msg-composer-banner-snippet">{editing.body ?? ""}</span>
            </span>
            {onCancelEdit ? (
              <Button
                size="xs"
                variant="ghost"
                shape="circle"
                icon={<IconClose />}
                aria-label={t.cancelBanner}
                onClick={onCancelEdit}
              />
            ) : null}
          </div>
        ) : null}

        {attachments.length > 0 ? (
          <div className="fa-msg-composer-attachments">
            {attachments.map((att) =>
              att.kind === "image" && att.previewUrl ? (
                <div key={att.id} className="fa-msg-staged-thumb">
                  <img src={att.previewUrl} alt={att.name} className="fa-msg-staged-img" />
                  {att.progress !== undefined && att.progress < 100 ? (
                    <span className="fa-msg-staged-progress">
                      <span
                        className="fa-msg-staged-progress-bar"
                        style={{ inlineSize: `${Math.max(0, Math.min(100, att.progress))}%` }}
                      />
                    </span>
                  ) : null}
                  {onRemoveAttachment ? (
                    <Button
                      size="xs"
                      variant="soft"
                      shape="circle"
                      icon={<IconClose />}
                      aria-label={t.removeAttachment(att.name)}
                      className="fa-msg-staged-remove"
                      onClick={() => onRemoveAttachment(att.id)}
                    />
                  ) : null}
                </div>
              ) : (
                <div key={att.id} className="fa-msg-staged-chip glass-control">
                  <FileIcon name={att.name} className="fa-msg-staged-file-icon" aria-hidden />
                  <span className="fa-msg-staged-file-meta">
                    <span className="fa-msg-staged-file-name">{att.name}</span>
                    {att.sizeBytes !== undefined ? (
                      <span className="fa-msg-staged-file-size" data-numeric="">
                        {formatBytes(att.sizeBytes, { locale })}
                      </span>
                    ) : null}
                  </span>
                  {onRemoveAttachment ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      shape="circle"
                      icon={<IconClose />}
                      aria-label={t.removeAttachment(att.name)}
                      onClick={() => onRemoveAttachment(att.id)}
                    />
                  ) : null}
                </div>
              ),
            )}
          </div>
        ) : null}

        <div className="fa-msg-composer-row">
          {showLeadingPlus ? (
            hasLeadingMenu ? (
              <Menu.Root>
                <Menu.Trigger
                  render={
                    <Button
                      size="sm"
                      variant="ghost"
                      shape="circle"
                      icon={<IconPlus />}
                      aria-label={t.attachAction}
                      disabled={disabled}
                    />
                  }
                />
                <Menu.Popup align="start" side="top">
                  {onAttachFiles ? (
                    <Menu.Item
                      icon={<IconAttach />}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {t.attachAction}
                    </Menu.Item>
                  ) : null}
                  {menuActions.map((item) => (
                    <Menu.Item
                      key={item.id}
                      icon={item.icon}
                      disabled={item.disabled}
                      onClick={item.onSelect}
                    >
                      {item.label}
                    </Menu.Item>
                  ))}
                </Menu.Popup>
              </Menu.Root>
            ) : (
              <Tooltip content={t.attachAction}>
                <Button
                  size="sm"
                  variant="ghost"
                  shape="circle"
                  icon={<IconPlus />}
                  aria-label={t.attachAction}
                  disabled={disabled}
                  onClick={() => fileInputRef.current?.click()}
                />
              </Tooltip>
            )
          ) : null}

          <textarea
            ref={textareaRef}
            rows={1}
            className="fa-msg-composer-input"
            value={text}
            maxLength={maxLength}
            disabled={disabled}
            placeholder={placeholder ?? t.composerPlaceholder}
            aria-label={placeholder ?? t.composerPlaceholder}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
          />

          <div className="fa-msg-composer-trailing">
            {showEmoji && !disabled ? (
              <EmojiPopover
                side="top"
                align="end"
                onPick={(pick) => insertEmoji(pick.emoji)}
                trigger={
                  <Button
                    size="sm"
                    variant="ghost"
                    shape="circle"
                    icon={<IconSmile />}
                    aria-label={t.emojiAction}
                  />
                }
              />
            ) : null}

            {disabledReason ? (
              <Tooltip content={disabledReason}>
                <span className="fa-msg-send-wrap" tabIndex={0}>
                  {sendButton}
                </span>
              </Tooltip>
            ) : (
              sendButton
            )}
          </div>
        </div>

        {onAttachFiles ? (
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={accept}
            className="fa-msg-file-input"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              if (files.length > 0) onAttachFiles(files)
              event.target.value = ""
            }}
          />
        ) : null}

        {dragging ? (
          <div className="fa-msg-composer-drop" aria-hidden="true">
            <IconAttach />
            <span>{t.dropFilesHere}</span>
          </div>
        ) : null}
      </div>

      {hasFooter ? (
        <div className="fa-msg-composer-footer">
          <div className="fa-msg-composer-footer-start">
            {activeChannel && channels && channels.length > 1 && onChannelChange ? (
              <Menu.Root>
                <Menu.Trigger
                  render={
                    <button
                      type="button"
                      className="fa-msg-channel-picker"
                      aria-label={t.channelLabel}
                    >
                      {activeChannel.icon ? <span aria-hidden="true">{activeChannel.icon}</span> : null}
                      <span>{activeChannel.label}</span>
                      {activeChannel.detail ? (
                        <span className="fa-msg-channel-detail">· {activeChannel.detail}</span>
                      ) : null}
                      <IconChevronDown className="fa-msg-channel-caret" aria-hidden />
                    </button>
                  }
                />
                <Menu.Popup align="start" side="top">
                  {channels.map((ch) => (
                    <Menu.Item
                      key={ch.id}
                      icon={ch.icon}
                      detail={ch.detail}
                      onClick={() => onChannelChange(ch.id)}
                    >
                      {ch.label}
                    </Menu.Item>
                  ))}
                </Menu.Popup>
              </Menu.Root>
            ) : activeChannel ? (
              <span className="fa-msg-channel-static">
                {activeChannel.icon ? <span aria-hidden="true">{activeChannel.icon}</span> : null}
                <span>{activeChannel.label}</span>
                {activeChannel.detail ? (
                  <span className="fa-msg-channel-detail">· {activeChannel.detail}</span>
                ) : null}
              </span>
            ) : null}
          </div>

          <div className="fa-msg-composer-footer-end">
            {counterText ? (
              <span className="fa-msg-composer-counter" data-numeric="">
                {counterText}
              </span>
            ) : null}
            {footerEnd}
          </div>
        </div>
      ) : null}
    </div>
  )
}
